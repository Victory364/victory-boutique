import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  console.log('Seeding Neon PostgreSQL database for Victory Boutique...');

  const dbData = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'server', 'data', 'db.json'), 'utf-8')
  );

  // 1. Seed Users
  console.log('Seeding users...');
  for (const user of dbData.users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        password: user.password,
        role: user.role,
        address: user.address,
        city: user.city,
        state: user.state,
        landmark: user.landmark,
      },
    });
  }

  // 2. Seed Products
  console.log('Seeding catalog products...');
  for (const prod of dbData.products) {
    await prisma.product.upsert({
      where: { id: prod.id },
      update: {},
      create: {
        id: prod.id,
        name: prod.name,
        category: prod.category,
        price: Number(prod.price),
        originalPrice: Number(prod.originalPrice),
        rating: Number(prod.rating),
        reviewsCount: Number(prod.reviewsCount),
        image: prod.image,
        description: prod.description,
        sizes: prod.sizes || [],
        colors: prod.colors || [],
        stock: Number(prod.stock) || 10,
        tag: prod.tag || null,
        featured: Boolean(prod.featured),
      },
    });
  }

  // 3. Seed Orders
  console.log('Seeding orders...');
  for (const ord of dbData.orders) {
    await prisma.order.upsert({
      where: { id: ord.id },
      update: {},
      create: {
        id: ord.id,
        userId: ord.userId || null,
        customerName: ord.customer.fullName,
        customerPhone: ord.customer.primaryPhone,
        customerWhatsapp: ord.customer.whatsappPhone,
        customerEmail: ord.customer.email,
        streetAddress: ord.customer.streetAddress,
        state: ord.customer.state,
        city: ord.customer.city,
        landmark: ord.customer.landmark,
        deliveryInstructions: ord.customer.deliveryInstructions,
        items: ord.items,
        pricing: ord.pricing,
        paymentMethod: ord.payment.method,
        paymentStatus: ord.payment.status,
        paymentRef: ord.payment.reference,
        paidAt: ord.payment.paidAt,
        deliveryStatus: ord.deliveryStatus,
        riderNote: ord.riderNote,
      },
    });
  }

  console.log('✅ Victory Boutique database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
