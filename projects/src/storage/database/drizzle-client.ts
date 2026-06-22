import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

const { Pool } = pg;

let pool: pg.Pool | null = null;
let db: ReturnType<typeof drizzle> | null = null;

function getPool(): pg.Pool {
  if (!pool) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not set');
    }
    
    // Parse the connection string
    const url = new URL(databaseUrl);
    pool = new Pool({
      host: url.hostname,
      port: parseInt(url.port, 10),
      user: url.username,
      password: url.password,
      database: url.pathname.slice(1), // Remove leading slash
      ssl: url.searchParams.get('sslmode') === 'require' ? {
        rejectUnauthorized: false,
      } : undefined,
    });
  }
  return pool;
}

export function getDb() {
  if (!db) {
    db = drizzle(getPool());
  }
  return db;
}

export { translationHistory } from './shared/schema';
