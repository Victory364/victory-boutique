import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { sql, checkDatabaseConnection } from './prisma.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'data', 'db.json');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

let isNeonActive = false;

// Check Neon database connection on startup & ensure Coupon table exists
checkDatabaseConnection().then(async (res) => {
  isNeonActive = res.connected;
  if (res.connected) {
    console.log('⚡ [Victory Boutique] LIVE Neon PostgreSQL connected!');
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS "Coupon" (
          "code" TEXT PRIMARY KEY,
          "discountPercent" INTEGER NOT NULL DEFAULT 10,
          "assignedTo" TEXT DEFAULT '',
          "isUsed" BOOLEAN NOT NULL DEFAULT FALSE,
          "usedByOrderId" TEXT,
          "usedAt" TIMESTAMP,
          "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS "StoreSettings" (
          "id" TEXT PRIMARY KEY,
          "bankName" TEXT NOT NULL,
          "accountNumber" TEXT NOT NULL,
          "accountName" TEXT NOT NULL,
          "announcementText" TEXT NOT NULL,
          "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS "Review" (
          "id" TEXT PRIMARY KEY,
          "productId" TEXT NOT NULL,
          "authorName" TEXT NOT NULL,
          "rating" INTEGER NOT NULL,
          "comment" TEXT NOT NULL,
          "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `;
      await sql`ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "proofImage" TEXT;`;
    } catch (e) {
      console.warn('Extra tables ensure warning:', e.message);
    }
  } else {
    console.log(`ℹ️ [Victory Boutique] Local fallback active: ${res.message}`);
  }
});

// Helper to read local fallback
function readDb() {
  try {
    if (!fs.existsSync(DB_FILE)) return { users: [], products: [], orders: [] };
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  } catch (err) {
    return { users: [], products: [], orders: [] };
  }
}

// Helper to write local fallback
function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    return false;
  }
}

// ================= AUTH ROUTES =================

// Register Customer
app.post('/api/auth/register', async (req, res) => {
  const { name, email, phone, password, address, city, state, landmark } = req.body;

  if (!name || !email || !password || !phone) {
    return res.status(400).json({ error: 'Name, email, phone number and password are required' });
  }

  // 1. Save directly to Neon PostgreSQL
  try {
    const existing = await sql`SELECT * FROM "User" WHERE email = ${email.toLowerCase().trim()} LIMIT 1`;
    if (existing && existing.length > 0) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const userId = 'usr-' + Date.now();
    const role = (email.toLowerCase().includes('admin') || req.body.role === 'admin') ? 'admin' : 'customer';

    const result = await sql`
      INSERT INTO "User" ("id", "name", "email", "phone", "password", "role", "address", "city", "state", "landmark", "createdAt")
      VALUES (${userId}, ${name.trim()}, ${email.toLowerCase().trim()}, ${phone.trim()}, ${password}, ${role}, ${address || ''}, ${city || 'Lagos'}, ${state || 'Lagos'}, ${landmark || ''}, ${new Date().toISOString()})
      RETURNING "id", "name", "email", "phone", "role", "address", "city", "state", "landmark", "createdAt";
    `;

    const newUser = result[0];
    const token = 'vb_token_' + Buffer.from(newUser.id + ':' + newUser.email).toString('base64');

    return res.status(201).json({
      message: 'Account created successfully in Neon PostgreSQL',
      token,
      user: newUser,
    });
  } catch (err) {
    console.warn('Neon register query error, falling back to local DB:', err.message);
  }

  // 2. Fallback to local DB
  const db = readDb();
  const existingUser = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: 'An account with this email already exists' });
  }

  const newUser = {
    id: 'usr-' + Date.now(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    password,
    role: email.toLowerCase().includes('admin') ? 'admin' : 'customer',
    address: address || '',
    city: city || 'Lagos',
    state: state || 'Lagos',
    landmark: landmark || '',
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  writeDb(db);

  const { password: _, ...userWithoutPass } = newUser;
  const token = 'vb_token_' + Buffer.from(newUser.id + ':' + newUser.email).toString('base64');

  res.status(201).json({
    message: 'Account created successfully',
    token,
    user: userWithoutPass,
  });
});

// Login User (Customer or Admin)
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  // 1. Query Neon PostgreSQL
  try {
    const users = await sql`
      SELECT "id", "name", "email", "phone", "password", "role", "address", "city", "state", "landmark", "createdAt"
      FROM "User"
      WHERE LOWER(email) = ${email.toLowerCase().trim()}
      LIMIT 1;
    `;

    if (users && users.length > 0) {
      const user = users[0];
      if (user.password === password) {
        const { password: _, ...userWithoutPass } = user;
        const token = 'vb_token_' + Buffer.from(user.id + ':' + user.email).toString('base64');
        return res.json({
          message: 'Login successful via Neon PostgreSQL',
          token,
          user: userWithoutPass,
        });
      } else {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
    }
  } catch (err) {
    console.warn('Neon login query error, falling back to local DB:', err.message);
  }

  // 2. Fallback to local DB
  const db = readDb();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { password: _, ...userWithoutPass } = user;
  const token = 'vb_token_' + Buffer.from(user.id + ':' + user.email).toString('base64');

  res.json({
    message: 'Login successful',
    token,
    user: userWithoutPass,
  });
});

// Reset Password (Verifies Email + Registered Phone Number in Neon PostgreSQL)
app.post('/api/auth/reset-password', async (req, res) => {
  const { email, phone, newPassword } = req.body;

  if (!email || !phone || !newPassword) {
    return res.status(400).json({ error: 'Email, registered phone number, and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  // Helper to compare phone numbers cleanly (handles 080..., +23480..., spaces, dashes)
  const normalizePhoneTail = (p) => String(p || '').replace(/[^0-9]/g, '').slice(-10);
  const incomingPhoneTail = normalizePhoneTail(phone);

  if (incomingPhoneTail.length < 9) {
    return res.status(400).json({ error: 'Please enter a valid registered phone number.' });
  }

  // 1. Update in Neon PostgreSQL
  try {
    const users = await sql`
      SELECT "id", "email", "phone"
      FROM "User"
      WHERE LOWER(email) = ${email.toLowerCase().trim()}
      LIMIT 1;
    `;

    if (users && users.length > 0) {
      const user = users[0];
      if (normalizePhoneTail(user.phone) !== incomingPhoneTail) {
        return res.status(403).json({
          error: 'The phone number does not match the one registered to this email address.'
        });
      }

      await sql`
        UPDATE "User"
        SET "password" = ${newPassword}
        WHERE "id" = ${user.id};
      `;

      // Also sync local fallback if present
      const db = readDb();
      const idx = db.users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase().trim());
      if (idx !== -1) {
        db.users[idx].password = newPassword;
        writeDb(db);
      }

      return res.json({
        success: true,
        message: 'Your password has been updated. You can now sign in with your new password.'
      });
    } else {
      return res.status(404).json({ error: 'No account found with that email address.' });
    }
  } catch (err) {
    console.warn('Neon reset-password error, falling back to local DB:', err.message);
  }

  // 2. Fallback to local DB
  const db = readDb();
  const userIdx = db.users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase().trim());
  if (userIdx === -1) {
    return res.status(404).json({ error: 'No account found with that email address.' });
  }

  if (normalizePhoneTail(db.users[userIdx].phone) !== incomingPhoneTail) {
    return res.status(403).json({
      error: 'The phone number does not match the one registered to this email address.'
    });
  }

  db.users[userIdx].password = newPassword;
  writeDb(db);

  return res.json({
    success: true,
    message: 'Your password has been updated. You can now sign in with your new password.'
  });
});

// Get Current User Profile
app.get('/api/auth/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const raw = Buffer.from(token.replace('vb_token_', ''), 'base64').toString('ascii');
    const [userId, userEmail] = raw.split(':');

    try {
      const users = await sql`
        SELECT "id", "name", "email", "phone", "role", "address", "city", "state", "landmark", "createdAt"
        FROM "User"
        WHERE id = ${userId} OR LOWER(email) = ${userEmail?.toLowerCase() || ''}
        LIMIT 1;
      `;
      if (users && users.length > 0) {
        return res.json({ user: users[0] });
      }
    } catch (e) {}

    const db = readDb();
    const user = db.users.find((u) => u.id === userId || u.email === userEmail);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    const { password: _, ...userWithoutPass } = user;
    res.json({ user: userWithoutPass });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// ================= PRODUCT ROUTES =================

// Get all products from Neon (also auto-cleans sold-out items older than 24 hours)
app.get('/api/products', async (req, res) => {
  try {
    // Automatically remove items that have been out of stock for 24+ hours (next-day cleanup)
    await sql`
      DELETE FROM "Product"
      WHERE "stock" <= 0 AND "updatedAt" < NOW() - INTERVAL '24 hours';
    `;

    const prods = await sql`
      SELECT * FROM "Product" ORDER BY "createdAt" DESC;
    `;
    if (prods !== undefined) {
      return res.json(prods);
    }
  } catch (err) {
    console.warn('Neon get products query error:', err.message);
  }

  const db = readDb();
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;
  const cleaned = (db.products || []).filter((p) => {
    if (Number(p.stock || 0) <= 0 && p.soldOutAt && now - new Date(p.soldOutAt).getTime() >= oneDayMs) {
      return false;
    }
    return true;
  });
  if (cleaned.length !== (db.products || []).length) {
    db.products = cleaned;
    writeDb(db);
  }
  res.json(cleaned);
});

// Add new boutique product to Neon
app.post('/api/products', async (req, res) => {
  const prodId = req.body.id || 'prod-' + Date.now();
  try {
    const created = await sql`
      INSERT INTO "Product" ("id", "name", "category", "price", "originalPrice", "rating", "reviewsCount", "image", "description", "sizes", "colors", "stock", "tag", "featured")
      VALUES (${prodId}, ${req.body.name}, ${req.body.category}, ${Number(req.body.price)}, ${Number(req.body.originalPrice || req.body.price)}, 0, 0, ${req.body.image}, ${req.body.description || ''}, ${req.body.sizes || []}, ${req.body.colors || []}, ${Number(req.body.stock) || 10}, ${req.body.tag || null}, ${Boolean(req.body.featured)})
      RETURNING *;
    `;
    return res.status(201).json(created[0]);
  } catch (err) {
    console.warn('Neon add product query error:', err.message);
  }

  const db = readDb();
  const product = { ...req.body, id: prodId, createdAt: new Date().toISOString() };
  db.products.unshift(product);
  writeDb(db);
  res.status(201).json(product);
});

// Delete a product from Neon
app.delete('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await sql`DELETE FROM "Product" WHERE "id" = ${id};`;
  } catch (err) {
    console.warn('Neon delete product error:', err.message);
  }

  const db = readDb();
  db.products = (db.products || []).filter((p) => p.id !== id);
  writeDb(db);
  res.json({ success: true, id });
});

// Update product price or restock quantity in Neon
app.patch('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  const price = Number(req.body.price);
  const originalPrice = Number(req.body.originalPrice || req.body.price);
  const stock = Number(req.body.stock);

  try {
    const updated = await sql`
      UPDATE "Product"
      SET "price" = ${price},
          "originalPrice" = ${originalPrice},
          "stock" = ${stock},
          "updatedAt" = CURRENT_TIMESTAMP
      WHERE "id" = ${id}
      RETURNING *;
    `;
    if (updated && updated.length > 0) {
      return res.json(updated[0]);
    }
  } catch (err) {
    console.warn('Neon update product error:', err.message);
  }

  const db = readDb();
  const idx = (db.products || []).findIndex((p) => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  db.products[idx] = { ...db.products[idx], price, originalPrice, stock };
  writeDb(db);
  res.json(db.products[idx]);
});

// ================= ORDER ROUTES =================

// Get all orders from Neon
app.get('/api/orders', async (req, res) => {
  const { userId } = req.query;

  try {
    let rows;
    if (userId) {
      rows = await sql`
        SELECT * FROM "Order"
        WHERE "userId" = ${userId} OR "customerEmail" = ${userId}
        ORDER BY "createdAt" DESC;
      `;
    } else {
      rows = await sql`
        SELECT * FROM "Order" ORDER BY "createdAt" DESC;
      `;
    }

    if (rows !== undefined) {
      const formatted = rows.map((o) => ({
        ...o,
        date: o.createdAt || new Date().toISOString(),
        customer: {
          fullName: o.customerName,
          primaryPhone: o.customerPhone,
          whatsappPhone: o.customerWhatsapp,
          email: o.customerEmail,
          streetAddress: o.streetAddress,
          state: o.state,
          city: o.city,
          landmark: o.landmark,
          deliveryInstructions: o.deliveryInstructions,
        },
        payment: {
          method: o.paymentMethod,
          status: o.paymentStatus,
          reference: o.paymentRef,
          paidAt: o.paidAt,
          proofImage: o.proofImage || null,
        },
      }));
      return res.json(formatted);
    }
  } catch (err) {
    console.warn('Neon get orders query error:', err.message);
  }

  const db = readDb();
  let orders = db.orders || [];
  if (userId) {
    orders = orders.filter((o) => o.userId === userId || o.customer?.email === userId);
  }
  res.json(orders);
});

// Create new paid order in Neon
app.post('/api/orders', async (req, res) => {
  const orderId = req.body.id || 'VB-' + Math.floor(100000 + Math.random() * 900000);

  try {
    await sql`
      INSERT INTO "Order" (
        "id", "userId", "customerName", "customerPhone", "customerWhatsapp", "customerEmail",
        "streetAddress", "state", "city", "landmark", "deliveryInstructions",
        "items", "pricing", "paymentMethod", "paymentStatus", "paymentRef", "paidAt", "deliveryStatus", "riderNote", "proofImage"
      ) VALUES (
        ${orderId},
        ${req.body.userId || null},
        ${req.body.customer.fullName},
        ${req.body.customer.primaryPhone},
        ${req.body.customer.whatsappPhone || req.body.customer.primaryPhone},
        ${req.body.customer.email || null},
        ${req.body.customer.streetAddress},
        ${req.body.customer.state},
        ${req.body.customer.city},
        ${req.body.customer.landmark},
        ${req.body.customer.deliveryInstructions || ''},
        ${JSON.stringify(req.body.items)},
        ${JSON.stringify(req.body.pricing)},
        ${req.body.payment.method},
        ${req.body.payment.status || 'PAID & VERIFIED'},
        ${req.body.payment.reference || 'REF-' + Date.now()},
        ${req.body.payment.paidAt || new Date().toLocaleTimeString()},
        ${req.body.deliveryStatus || 'Processing & Packing'},
        ${req.body.riderNote || ''},
        ${req.body.payment.proofImage || null}
      );
    `;
    // Self-destruct one-time coupon if used on this order
    if (req.body.pricing?.couponCode) {
      const usedCode = String(req.body.pricing.couponCode).trim().toUpperCase();
      try {
        await sql`
          UPDATE "Coupon"
          SET "isUsed" = TRUE, "usedByOrderId" = ${orderId}, "usedAt" = CURRENT_TIMESTAMP
          WHERE "code" = ${usedCode};
        `;
      } catch (e) {}
    }
    return res.status(201).json(req.body);
  } catch (err) {
    console.warn('Neon create order query error:', err.message);
  }

  const db = readDb();
  const newOrder = {
    ...req.body,
    id: orderId,
    date: req.body.date || new Date().toISOString(),
    deliveryStatus: req.body.deliveryStatus || 'Processing & Packing',
  };
  db.orders.unshift(newOrder);
  if (req.body.pricing?.couponCode && Array.isArray(db.coupons)) {
    const usedCode = String(req.body.pricing.couponCode).trim().toUpperCase();
    db.coupons = db.coupons.map((c) =>
      c.code === usedCode ? { ...c, isUsed: true, usedByOrderId: orderId, usedAt: new Date().toISOString() } : c
    );
  }
  writeDb(db);
  res.status(201).json(newOrder);
});

// Update order status in Neon (deducts product stock automatically when marked Delivered)
app.patch('/api/orders/:id/status', async (req, res) => {
  const { id } = req.params;
  const { deliveryStatus } = req.body;

  try {
    // Fetch current order before updating so we only deduct stock once on transition to Delivered
    const existingRows = await sql`SELECT * FROM "Order" WHERE "id" = ${id} LIMIT 1;`;
    const existingOrder = existingRows && existingRows[0];

    const updated = await sql`
      UPDATE "Order"
      SET "deliveryStatus" = ${deliveryStatus}, "updatedAt" = CURRENT_TIMESTAMP
      WHERE "id" = ${id}
      RETURNING *;
    `;

    let stockDeducted = false;
    if (
      existingOrder &&
      existingOrder.deliveryStatus !== 'Delivered' &&
      deliveryStatus === 'Delivered'
    ) {
      const orderItems = Array.isArray(existingOrder.items)
        ? existingOrder.items
        : typeof existingOrder.items === 'string'
        ? JSON.parse(existingOrder.items)
        : [];

      for (const item of orderItems) {
        const qty = Number(item.quantity || 1);
        if (item.id) {
          await sql`
            UPDATE "Product"
            SET "stock" = GREATEST(0, "stock" - ${qty}),
                "updatedAt" = CURRENT_TIMESTAMP
            WHERE "id" = ${item.id};
          `;
        }
      }
      stockDeducted = true;
    }

    if (updated && updated.length > 0) {
      return res.json({ ...updated[0], stockDeducted });
    }
  } catch (err) {
    console.warn('Neon update status query error:', err.message);
  }

  const db = readDb();
  const orderIndex = db.orders.findIndex((o) => o.id === id);
  if (orderIndex === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const prevStatus = db.orders[orderIndex].deliveryStatus;
  db.orders[orderIndex].deliveryStatus = deliveryStatus;

  if (prevStatus !== 'Delivered' && deliveryStatus === 'Delivered') {
    const orderItems = db.orders[orderIndex].items || [];
    db.products = (db.products || []).map((p) => {
      const match = orderItems.find((it) => it.id === p.id);
      if (!match) return p;
      const nextStock = Math.max(0, Number(p.stock || 0) - Number(match.quantity || 1));
      return {
        ...p,
        stock: nextStock,
        soldOutAt: nextStock === 0 ? new Date().toISOString() : p.soldOutAt
      };
    });
  }

  writeDb(db);
  res.json(db.orders[orderIndex]);
});

// Clear all orders (Admin only)
app.delete('/api/orders', async (req, res) => {
  try {
    await sql`DELETE FROM "Order";`;
  } catch (err) {
    console.warn('Neon clear orders error:', err.message);
  }

  const db = readDb();
  db.orders = [];
  writeDb(db);
  res.json({ message: 'All orders have been cleared successfully' });
});

// ================= ONE-TIME COUPON ROUTES (ANTI-SHARING) =================

function makeUniqueCouponCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `VB-${suffix}`;
}

// List all generated coupons (Admin)
app.get('/api/coupons', async (req, res) => {
  try {
    const rows = await sql`SELECT * FROM "Coupon" ORDER BY "createdAt" DESC;`;
    if (rows !== undefined) {
      return res.json(rows);
    }
  } catch (err) {
    console.warn('Neon get coupons error:', err.message);
  }
  const db = readDb();
  res.json(db.coupons || []);
});

// Generate a new unique single-use coupon code (Admin)
app.post('/api/coupons/generate', async (req, res) => {
  const discountPercent = Number(req.body.discountPercent) === 20 ? 20 : 10;
  const assignedTo = String(req.body.assignedTo || '').trim();
  const code = makeUniqueCouponCode();

  try {
    const inserted = await sql`
      INSERT INTO "Coupon" ("code", "discountPercent", "assignedTo", "isUsed")
      VALUES (${code}, ${discountPercent}, ${assignedTo}, FALSE)
      RETURNING *;
    `;
    if (inserted && inserted.length > 0) {
      return res.status(201).json(inserted[0]);
    }
  } catch (err) {
    console.warn('Neon generate coupon error:', err.message);
  }

  const db = readDb();
  if (!Array.isArray(db.coupons)) db.coupons = [];
  const coupon = {
    code,
    discountPercent,
    assignedTo,
    isUsed: false,
    usedByOrderId: null,
    usedAt: null,
    createdAt: new Date().toISOString(),
  };
  db.coupons.unshift(coupon);
  writeDb(db);
  res.status(201).json(coupon);
});

// Validate a one-time coupon code (Customer Cart)
app.post('/api/coupons/validate', async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) {
    return res.status(400).json({ error: 'Please enter a coupon code.' });
  }

  try {
    const rows = await sql`SELECT * FROM "Coupon" WHERE "code" = ${code} LIMIT 1;`;
    if (rows && rows.length > 0) {
      const coupon = rows[0];
      if (coupon.isUsed) {
        return res.status(400).json({ error: 'This coupon code has already been used and has expired.' });
      }
      return res.json({
        valid: true,
        code: coupon.code,
        discountPercent: coupon.discountPercent,
      });
    } else {
      return res.status(404).json({ error: 'Invalid or expired coupon code.' });
    }
  } catch (err) {
    console.warn('Neon validate coupon error:', err.message);
  }

  const db = readDb();
  const coupon = (db.coupons || []).find((c) => c.code === code);
  if (!coupon) {
    return res.status(404).json({ error: 'Invalid or expired coupon code.' });
  }
  if (coupon.isUsed) {
    return res.status(400).json({ error: 'This coupon code has already been used and has expired.' });
  }
  res.json({ valid: true, code: coupon.code, discountPercent: coupon.discountPercent });
});

// Delete / revoke a coupon code (Admin)
app.delete('/api/coupons/:code', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  try {
    await sql`DELETE FROM "Coupon" WHERE "code" = ${code};`;
  } catch (err) {
    console.warn('Neon delete coupon error:', err.message);
  }
  const db = readDb();
  db.coupons = (db.coupons || []).filter((c) => c.code !== code);
  writeDb(db);
  res.json({ success: true, code });
});

// ================= STORE SETTINGS (BANK ACCOUNT & ANNOUNCEMENT) =================

const DEFAULT_SETTINGS = {
  id: 'main',
  bankName: 'Moniepoint Microfinance Bank',
  accountNumber: '8129482103',
  accountName: 'Victory Boutique Luxury Ltd',
  announcementText: '100% PRE-PAID SECURE STORE: Online payment required before dispatch. Our riders will call you on arrival at your location!'
};

app.get('/api/settings', async (req, res) => {
  try {
    const rows = await sql`SELECT * FROM "StoreSettings" WHERE "id" = 'main' LIMIT 1;`;
    if (rows && rows.length > 0) {
      return res.json(rows[0]);
    }
  } catch (err) {
    console.warn('Neon get settings error:', err.message);
  }
  const db = readDb();
  res.json(db.settings || DEFAULT_SETTINGS);
});

app.put('/api/settings', async (req, res) => {
  const bankName = String(req.body.bankName || DEFAULT_SETTINGS.bankName).trim();
  const accountNumber = String(req.body.accountNumber || DEFAULT_SETTINGS.accountNumber).trim();
  const accountName = String(req.body.accountName || DEFAULT_SETTINGS.accountName).trim();
  const announcementText = String(req.body.announcementText || DEFAULT_SETTINGS.announcementText).trim();

  try {
    const saved = await sql`
      INSERT INTO "StoreSettings" ("id", "bankName", "accountNumber", "accountName", "announcementText", "updatedAt")
      VALUES ('main', ${bankName}, ${accountNumber}, ${accountName}, ${announcementText}, CURRENT_TIMESTAMP)
      ON CONFLICT ("id") DO UPDATE SET
        "bankName" = EXCLUDED."bankName",
        "accountNumber" = EXCLUDED."accountNumber",
        "accountName" = EXCLUDED."accountName",
        "announcementText" = EXCLUDED."announcementText",
        "updatedAt" = CURRENT_TIMESTAMP
      RETURNING *;
    `;
    if (saved && saved.length > 0) {
      return res.json(saved[0]);
    }
  } catch (err) {
    console.warn('Neon save settings error:', err.message);
  }

  const db = readDb();
  db.settings = { id: 'main', bankName, accountNumber, accountName, announcementText };
  writeDb(db);
  res.json(db.settings);
});

// ================= PRODUCT REVIEWS ROUTES =================

app.get('/api/reviews', async (req, res) => {
  const { productId } = req.query;
  try {
    const rows = productId
      ? await sql`SELECT * FROM "Review" WHERE "productId" = ${String(productId)} ORDER BY "createdAt" DESC;`
      : await sql`SELECT * FROM "Review" ORDER BY "createdAt" DESC;`;
    if (rows !== undefined) {
      return res.json(rows);
    }
  } catch (err) {
    console.warn('Neon get reviews error:', err.message);
  }
  const db = readDb();
  const all = db.reviews || [];
  res.json(productId ? all.filter((r) => r.productId === productId) : all);
});

app.post('/api/reviews', async (req, res) => {
  const { productId, authorName, rating, comment } = req.body;
  if (!productId || !authorName || !comment) {
    return res.status(400).json({ error: 'Name and review comment are required.' });
  }
  const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const reviewId = 'rev-' + Date.now();

  try {
    const inserted = await sql`
      INSERT INTO "Review" ("id", "productId", "authorName", "rating", "comment")
      VALUES (${reviewId}, ${String(productId)}, ${String(authorName).trim()}, ${cleanRating}, ${String(comment).trim()})
      RETURNING *;
    `;
    // Recalculate real average rating & reviewsCount from real Review rows in Neon
    await sql`
      UPDATE "Product"
      SET "reviewsCount" = (SELECT COUNT(*)::int FROM "Review" WHERE "productId" = ${String(productId)}),
          "rating" = COALESCE((SELECT ROUND(AVG("rating")::numeric, 1)::float FROM "Review" WHERE "productId" = ${String(productId)}), 0)
      WHERE "id" = ${String(productId)};
    `;
    if (inserted && inserted.length > 0) {
      return res.status(201).json(inserted[0]);
    }
  } catch (err) {
    console.warn('Neon add review error:', err.message);
  }

  const db = readDb();
  if (!Array.isArray(db.reviews)) db.reviews = [];
  const review = {
    id: reviewId,
    productId: String(productId),
    authorName: String(authorName).trim(),
    rating: cleanRating,
    comment: String(comment).trim(),
    createdAt: new Date().toISOString()
  };
  db.reviews.unshift(review);
  writeDb(db);
  res.status(201).json(review);
});

// Ultra-fast keep-alive ping (responds instantly with no DB wait)
app.get('/api/ping', (req, res) => {
  res.status(200).send('OK');
});

// Health check with Neon PostgreSQL
app.get('/api/health', async (req, res) => {
  const dbStatus = await checkDatabaseConnection();
  res.json({
    status: 'ok',
    store: 'Victory Boutique',
    time: new Date().toISOString(),
    database: {
      provider: 'Neon Serverless PostgreSQL',
      orm: 'Prisma Schema + Neon Serverless Client',
      connected: dbStatus.connected,
      message: dbStatus.message,
      neonDetails: dbStatus.details,
    },
  });
});

// Serve built React frontend (dist/) in production (Render deployment)
const DIST_DIR = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(DIST_DIR, 'index.html'));
    }
    next();
  });
}

app.listen(PORT, () => {
  console.log(`[Victory Boutique Backend] Running on http://localhost:${PORT}`);
});
