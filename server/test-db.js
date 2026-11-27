import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

console.log('Testing connection to URL:', process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@'));

const prisma = new PrismaClient({
  log: ['info', 'warn', 'error'],
});

async function test() {
  try {
    const res = await prisma.$queryRaw`SELECT 1 as connected, NOW() as server_time`;
    console.log('SUCCESS! Connected to Neon PostgreSQL:', res);
  } catch (err) {
    console.error('Connection error details:', err);
  } finally {
    await prisma.$disconnect();
  }
}

test();
