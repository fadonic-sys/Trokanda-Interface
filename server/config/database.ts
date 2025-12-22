import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

interface DatabaseConfig {
  connectionString: string;
  ssl: boolean | { rejectUnauthorized: boolean };
  max: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
}

function getDatabaseConfig(): DatabaseConfig {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    throw new Error("FATAL: DATABASE_URL non définie");
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const isNeon = databaseUrl.includes('neon.tech');
  const isSupabase = databaseUrl.includes('supabase');
  const isRailway = databaseUrl.includes('railway.app');
  const isReplit = databaseUrl.includes('helium') || databaseUrl.includes('replit');
  
  const needsSSL = isProduction || isNeon || isSupabase || isRailway;

  return {
    connectionString: databaseUrl,
    ssl: needsSSL ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 30000,
  };
}

export function logDatabaseConnection(): void {
  const databaseUrl = process.env.DATABASE_URL || '';
  const maskedUrl = databaseUrl.replace(/:[^:@]+@/, ':***@');
  
  console.log("=== DATABASE CONNECTION ===");
  console.log(`DATABASE_URL: ${maskedUrl.substring(0, 80)}...`);
  console.log(`NODE_ENV: ${process.env.NODE_ENV || 'development'}`);
  
  if (databaseUrl.includes('helium')) {
    console.log("PROVIDER: Replit PostgreSQL (helium)");
  } else if (databaseUrl.includes('neon.tech')) {
    console.log("PROVIDER: Neon");
  } else if (databaseUrl.includes('supabase')) {
    console.log("PROVIDER: Supabase");
  } else if (databaseUrl.includes('railway.app')) {
    console.log("PROVIDER: Railway");
  } else {
    console.log("PROVIDER: Unknown/Custom");
  }
  console.log("===========================");
}

export async function testDatabaseConnection(pool: pg.Pool): Promise<boolean> {
  const startTime = Date.now();
  
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time, current_database() as db_name');
    client.release();
    
    const duration = Date.now() - startTime;
    console.log(`Database connection OK (${duration}ms) - DB: ${result.rows[0].db_name}`);
    return true;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    console.error(`Database connection FAILED (${duration}ms): ${error.message}`);
    return false;
  }
}

const config = getDatabaseConfig();
export const pool = new Pool(config);
export const db = drizzle(pool, { schema });
