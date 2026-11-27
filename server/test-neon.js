import { neon, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import dotenv from 'dotenv';

dotenv.config();

// Configure WebSocket for Node environment
neonConfig.webSocketConstructor = ws;

const sql = neon(process.env.DATABASE_URL);

async function main() {
  try {
    console.log('Querying Neon over HTTPS/WebSocket...');
    const result = await sql`SELECT 1 as success, current_database() as db, NOW() as server_time`;
    console.log('🎉 SUCCESSFUL NEON CONNECTION OVER HTTPS/WEBSOCKET!');
    console.log(result);
  } catch (err) {
    console.error('Neon Error:', err);
  }
}

main();
