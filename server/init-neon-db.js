import { neon } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sql = neon(process.env.DATABASE_URL);

async function initNeon() {
  console.log('🚀 Initializing Neon PostgreSQL Database for Victory Boutique...');

  // 1. Create User table
  console.log('Creating "User" table...');
  await sql`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT UNIQUE NOT NULL,
      "phone" TEXT NOT NULL,
      "password" TEXT NOT NULL,
      "role" TEXT NOT NULL DEFAULT 'customer',
      "address" TEXT,
      "city" TEXT,
      "state" TEXT,
      "landmark" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // 2. Create Product table
  console.log('Creating "Product" table...');
  await sql`
    CREATE TABLE IF NOT EXISTS "Product" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "category" TEXT NOT NULL,
      "price" DOUBLE PRECISION NOT NULL,
      "originalPrice" DOUBLE PRECISION NOT NULL,
      "rating" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
      "reviewsCount" INTEGER NOT NULL DEFAULT 0,
      "image" TEXT NOT NULL,
      "description" TEXT NOT NULL,
      "sizes" TEXT[] NOT NULL DEFAULT '{}',
      "colors" TEXT[] NOT NULL DEFAULT '{}',
      "stock" INTEGER NOT NULL DEFAULT 10,
      "tag" TEXT,
      "featured" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // 3. Create Order table
  console.log('Creating "Order" table...');
  await sql`
    CREATE TABLE IF NOT EXISTS "Order" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT,
      "customerName" TEXT NOT NULL,
      "customerPhone" TEXT NOT NULL,
      "customerWhatsapp" TEXT,
      "customerEmail" TEXT,
      "streetAddress" TEXT NOT NULL,
      "state" TEXT NOT NULL,
      "city" TEXT NOT NULL,
      "landmark" TEXT NOT NULL,
      "deliveryInstructions" TEXT,
      "items" JSONB NOT NULL,
      "pricing" JSONB NOT NULL,
      "paymentMethod" TEXT NOT NULL,
      "paymentStatus" TEXT NOT NULL DEFAULT 'PAID & VERIFIED',
      "paymentRef" TEXT,
      "paidAt" TEXT,
      "deliveryStatus" TEXT NOT NULL DEFAULT 'Processing & Packing',
      "riderNote" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `;

  console.log('✅ Tables created in Neon PostgreSQL!');

  // 4. Seed initial data
  console.log('📦 Seeding initial data from local DB...');
  const dbData = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'data', 'db.json'), 'utf-8')
  );

  // Seed Users
  for (const u of dbData.users) {
    await sql`
      INSERT INTO "User" ("id", "name", "email", "phone", "password", "role", "address", "city", "state", "landmark", "createdAt")
      VALUES (${u.id}, ${u.name}, ${u.email.toLowerCase()}, ${u.phone}, ${u.password}, ${u.role}, ${u.address || ''}, ${u.city || ''}, ${u.state || ''}, ${u.landmark || ''}, ${u.createdAt || new Date().toISOString()})
      ON CONFLICT ("email") DO UPDATE SET
        "name" = EXCLUDED."name",
        "phone" = EXCLUDED."phone",
        "role" = EXCLUDED."role";
    `;
  }
  console.log('✅ Users seeded successfully into Neon!');

  // Seed Products
  for (const p of dbData.products) {
    await sql`
      INSERT INTO "Product" ("id", "name", "category", "price", "originalPrice", "rating", "reviewsCount", "image", "description", "sizes", "colors", "stock", "tag", "featured")
      VALUES (${p.id}, ${p.name}, ${p.category}, ${Number(p.price)}, ${Number(p.originalPrice)}, ${Number(p.rating)}, ${Number(p.reviewsCount)}, ${p.image}, ${p.description}, ${p.sizes || []}, ${p.colors || []}, ${Number(p.stock) || 10}, ${p.tag || null}, ${Boolean(p.featured)})
      ON CONFLICT ("id") DO UPDATE SET
        "price" = EXCLUDED."price",
        "stock" = EXCLUDED."stock";
    `;
  }
  console.log('✅ Catalog products seeded successfully into Neon!');

  // Seed Orders
  for (const o of dbData.orders) {
    await sql`
      INSERT INTO "Order" ("id", "userId", "customerName", "customerPhone", "customerWhatsapp", "customerEmail", "streetAddress", "state", "city", "landmark", "deliveryInstructions", "items", "pricing", "paymentMethod", "paymentStatus", "paymentRef", "paidAt", "deliveryStatus", "riderNote")
      VALUES (${o.id}, ${o.userId || null}, ${o.customer.fullName}, ${o.customer.primaryPhone}, ${o.customer.whatsappPhone || ''}, ${o.customer.email || ''}, ${o.customer.streetAddress}, ${o.customer.state}, ${o.customer.city}, ${o.customer.landmark}, ${o.customer.deliveryInstructions || ''}, ${JSON.stringify(o.items)}, ${JSON.stringify(o.pricing)}, ${o.payment.method}, ${o.payment.status}, ${o.payment.reference || ''}, ${o.payment.paidAt || ''}, ${o.deliveryStatus}, ${o.riderNote || ''})
      ON CONFLICT ("id") DO NOTHING;
    `;
  }
  console.log('✅ Orders seeded successfully into Neon!');

  console.log('🎉 NEON POSTGRESQL IS READY FOR VICTORY BOUTIQUE!');
}

initNeon().catch((err) => {
  console.error('Error initializing Neon:', err);
  process.exit(1);
});
