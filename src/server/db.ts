/**
 * Minimal SQL access. Production: Neon serverless driver over HTTPS (DATABASE_URL). Tests: in-memory PGlite
 * (set DB_DRIVER=pglite). Only parameterised queries ($1, $2 …) are used — never string-built SQL.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export type Row = Record<string, unknown>;
export interface Db {
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
}

let db: Db | null = null;
let migrated: Promise<void> | null = null;

export function isDbConfigured(): boolean {
  return process.env.DB_DRIVER === "pglite" || !!process.env.DATABASE_URL;
}

async function create(): Promise<Db> {
  if (process.env.DB_DRIVER === "pglite") {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite();
    return { query: async <T extends Row>(sql: string, params: unknown[] = []) => (await pg.query<T>(sql, params)).rows };
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Database is not configured.");
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(url);
  return { query: async <T extends Row>(text: string, params: unknown[] = []) => (await sql.query(text, params)) as T[] };
}

/** Lazily connect and apply db/schema.sql once per process (idempotent DDL). */
export async function getDb(): Promise<Db> {
  if (!db) db = await create();
  if (!migrated) {
    const ddl = readFileSync(path.join(process.cwd(), "db/schema.sql"), "utf8");
    const d = db;
    migrated = (async () => {
      for (const stmt of ddl.split(/;\s*\n/).map((s) => s.replace(/--.*$/gm, "").trim()).filter(Boolean)) await d.query(stmt);
    })();
  }
  await migrated;
  return db;
}

/** Tests only: drop the singleton so each test file starts with a fresh in-memory database. */
export function resetDbForTests(): void {
  db = null;
  migrated = null;
}
