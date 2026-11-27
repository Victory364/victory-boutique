import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function main() {
  try {
    console.log('Connecting via pg client...');
    await client.connect();
    console.log('Connected! Querying database...');
    const res = await client.query('SELECT 1 as success, current_database() as db, NOW() as time');
    console.log('QUERY SUCCESSFUL:', res.rows[0]);
  } catch (err) {
    console.error('PG Error:', err.message);
  } finally {
    await client.end();
  }
}

main();
