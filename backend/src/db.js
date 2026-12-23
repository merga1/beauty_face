import pg from 'pg';
import dotenv from 'dotenv';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}
if (!/^postgres(?:ql)?:\/\//i.test(connectionString)) {
  throw new Error('DATABASE_URL must start with postgresql://');
}

// Cloud databases (Supabase, Neon) require SSL. Verify their certificates by
// default; an explicit false is available for local development only.
const isRemoteDb = /supabase\.co|supabase\.com|neon\.tech|sslmode=(require|verify-ca|verify-full)/i.test(connectionString || '');
const useTls = process.env.PGSSL !== undefined ? process.env.PGSSL === 'true' : isRemoteDb;
const verifyTlsCertificate = process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false';
let databaseCa;
if (useTls && verifyTlsCertificate) {
  if (process.env.PGSSL_CA_CERT?.trim()) {
    databaseCa = process.env.PGSSL_CA_CERT.replace(/\\n/g, '\n').trim();
  } else if (process.env.PGSSL_CA_FILE?.trim()) {
    try {
      databaseCa = readFileSync(process.env.PGSSL_CA_FILE.trim(), 'utf8');
    } catch {
      throw new Error('PGSSL_CA_FILE is configured but its certificate file could not be read');
    }
  }
}

export const pool = new Pool({
  connectionString,
  ssl: useTls ? { rejectUnauthorized: verifyTlsCertificate, ...(databaseCa ? { ca: databaseCa } : {}) } : undefined,
  max: Number(process.env.PG_POOL_MAX || 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: Number(process.env.PG_CONNECT_TIMEOUT_MS || 15_000),
});

pool.on('error', (error) => {
  console.error('Unexpected idle PostgreSQL client error', error.message);
});
