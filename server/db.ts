import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

// Priorité : SUPABASE_DATABASE_URL > DATABASE_URL
const databaseUrl = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL or SUPABASE_DATABASE_URL must be set. Did you forget to provision a database?",
  );
}
const isProduction = process.env.NODE_ENV === 'production';
const isExternalProvider = databaseUrl.includes('neon.tech') || 
                           databaseUrl.includes('supabase') || 
                           databaseUrl.includes('railway.app');

function logDatabaseConnection(): void {
  const maskedUrl = databaseUrl.replace(/:[^:@]+@/, ':***@');
  
  console.log("=== DATABASE CONNECTION ===");
  console.log(`URL: ${maskedUrl.substring(0, 70)}...`);
  console.log(`ENV: ${process.env.NODE_ENV || 'development'}`);
  
  if (databaseUrl.includes('helium')) {
    console.log("PROVIDER: Replit PostgreSQL");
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

logDatabaseConnection();

export const pool = new Pool({ 
  connectionString: databaseUrl,
  ssl: (isProduction || isExternalProvider) ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 30000,
});

export async function testDatabaseConnection(): Promise<boolean> {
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

export const db = drizzle(pool, { schema });
