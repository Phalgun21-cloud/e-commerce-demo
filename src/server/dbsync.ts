/** Synchronous node:sqlite access for scripts (seed). The app uses ./db.ts (async, local file or Turso). */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { SCHEMA, MIGRATIONS } from "./schema.ts";


type G = typeof globalThis & { __akdb?: DatabaseSync };

/** Read-only serverless hosts (Vercel, Netlify, AWS Lambda) can only write to the temp dir. */
export const isReadOnlyHost = () => Boolean(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);

/**
 * Where the SQLite file lives. Locally: data/adaa.db. On read-only hosts: a copy of the bundled
 * demo snapshot (data/seed.db) in the temp dir. That copy is per-instance and resets on cold starts,
 * so use DATABASE_PATH on a persistent disk (or a hosted DB) for real orders.
 */
function resolveDbFile(): string {
  if (process.env.DATABASE_PATH) {
    // Persistent disk (Railway/Render/Fly volume): start from the demo snapshot the first time.
    const target = process.env.DATABASE_PATH;
    const seed = path.join(/* turbopackIgnore: true */ process.cwd(), "data", "seed.db");
    if (target !== ":memory:" && !fs.existsSync(target) && fs.existsSync(seed)) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(seed, target);
    }
    return target;
  }
  const local = path.join(/* turbopackIgnore: true */ process.cwd(), "data", "adaa.db");
  if (!isReadOnlyHost()) return local;
  const tmp = path.join(os.tmpdir(), "adaa.db");
  if (!fs.existsSync(tmp)) {
    const seed = path.join(/* turbopackIgnore: true */ process.cwd(), "data", "seed.db");
    if (fs.existsSync(seed)) fs.copyFileSync(seed, tmp);
  }
  return tmp;
}

export function db(): DatabaseSync {
  const g = globalThis as G;
  if (g.__akdb) return g.__akdb;
  const file = resolveDbFile();
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const d = new DatabaseSync(file);
  d.exec(SCHEMA);
  migrate(d);
  g.__akdb = d;
  return d;
}

/** Additive, idempotent migrations for databases created by older versions. */
function migrate(d: DatabaseSync) {
  const has = (table: string, col: string) => d.prepare(`PRAGMA table_info(${table})`).all().some((c) => (c as { name: string }).name === col);
  for (const [t, c, def] of MIGRATIONS) if (!has(t, c)) d.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${def}`);
}

export function resetDbForTests() {
  (globalThis as G).__akdb = undefined;
}

type Param = string | number | null | bigint;
export function all<T = Record<string, unknown>>(sql: string, ...p: Param[]): T[] {
  // node:sqlite returns null-prototype rows; copy to plain objects so they can cross the RSC boundary.
  return db().prepare(sql).all(...p).map((r) => ({ ...r })) as unknown as T[];
}
export function one<T = Record<string, unknown>>(sql: string, ...p: Param[]): T | undefined {
  const r = db().prepare(sql).get(...p);
  return (r ? { ...r } : undefined) as unknown as T | undefined;
}
export function run(sql: string, ...p: Param[]) {
  const r = db().prepare(sql).run(...p);
  return { changes: Number(r.changes), id: Number(r.lastInsertRowid) };
}

/** Run fn inside an immediate (write-locked) transaction. Throws roll back. */
export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    d.exec("COMMIT");
    return out;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
