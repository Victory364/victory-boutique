import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Neon Serverless SQL Client
export const sql = neon(process.env.DATABASE_URL);

// Helper to check live database connectivity
export async function checkDatabaseConnection() {
  try {
    if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('placeholder')) {
      return { connected: false, message: 'DATABASE_URL contains placeholder. Update .env with your Neon connection string.' };
    }
    const res = await sql`SELECT 1 as connected, current_database() as db, NOW() as server_time`;
    return {
      connected: true,
      message: 'Connected to Neon PostgreSQL',
      details: res[0]
    };
  } catch (err) {
    return { connected: false, message: err.message };
  }
}

export default sql;
