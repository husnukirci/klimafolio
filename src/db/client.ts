import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

// Created on first use, never at import: `next build` evaluates every route
// module to collect config, and the build must not require a database.
let cached: ReturnType<typeof create> | null = null;

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set; see .env.example");
  }
  const pool = new Pool({ connectionString: url });
  return { pool, db: drizzle(pool, { schema }) };
}

export function getDb() {
  cached ??= create();
  return cached.db;
}

export function getPool() {
  cached ??= create();
  return cached.pool;
}
