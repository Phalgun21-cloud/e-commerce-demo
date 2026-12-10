/**
 * App database access (async). One API, two backends:
 * - TURSO_DATABASE_URL set (e.g. on Vercel): hosted libSQL/Turso, shared by every server instance.
 * - otherwise: a local SQLite file via libSQL (data/adaa.db, or DATABASE_PATH).
 * Scripts that need synchronous access (seed) use ./dbsync.ts.
 */
import { createClient, type Client, type InStatement, type ResultSet, type Transaction } from "@libsql/client";
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SCHEMA, MIGRATIONS } from "./schema.ts";

type G = typeof globalThis & { __akclient?: Promise<Client> };
const txStore = new AsyncLocalStorage<Transaction>();

/** Read-only serverless hosts (Vercel, Netlify, AWS Lambda) can only write to the temp dir. */
export const isReadOnlyHost = () => Boolean(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
const remoteUrl = () => process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || "";
export const usingRemoteDb = () => Boolean(remoteUrl());

/** Local file path (only when no remote DB is configured). */
function resolveDbFile(): string {
  const seed = path.join(/* turbopackIgnore: true */ process.cwd(), "data", "seed.db");
  if (process.env.DATABASE_PATH) {
    const target = process.env.DATABASE_PATH;
    if (target !== ":memory:" && process.env.DATABASE_SEED !== "0" && !fs.existsSync(target) && fs.existsSync(seed)) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(seed, target); // persistent disk: start from the demo snapshot
    }
    return target;
  }
  const local = path.join(/* turbopackIgnore: true */ process.cwd(), "data", "adaa.db");
  if (!isReadOnlyHost()) return local;
  // Read-only host without a remote DB: per-instance temp copy (demo only; data is not shared between instances).
  const tmp = path.join(os.tmpdir(), "adaa.db");
  if (!fs.existsSync(tmp) && fs.existsSync(seed)) fs.copyFileSync(seed, tmp);
  return tmp;
}

async function open(): Promise<Client> {
  let c: Client;
  if (usingRemoteDb()) {
    c = createClient({ url: remoteUrl(), authToken: process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN });
    await c.executeMultiple(SCHEMA.replace(/PRAGMA journal_mode = WAL;\n?/, ""));
  } else {
    const file = resolveDbFile();
    if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
    c = createClient({ url: file === ":memory:" ? ":memory:" : `file:${file.replace(/\\/g, "/")}` });
    await c.executeMultiple(SCHEMA);
    await c.execute("PRAGMA busy_timeout = 5000");
  }
  for (const [t, col, def] of MIGRATIONS) {
    const cols = await c.execute(`PRAGMA table_info(${t})`);
    if (!cols.rows.some((r) => r.name === col)) await c.execute(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
  }
  return c;
}

export function client(): Promise<Client> {
  const g = globalThis as G;
  if (!g.__akclient) g.__akclient = open().catch((e) => { g.__akclient = undefined; throw e; });
  return g.__akclient;
}

export function resetDbForTests() {
  const g = globalThis as G;
  g.__akclient?.then((c) => c.close()).catch(() => {});
  g.__akclient = undefined;
}

type Param = string | number | null | bigint;
async function exec(sql: string, args: Param[]): Promise<ResultSet> {
  const stmt: InStatement = { sql, args: args.map((a) => (typeof a === "bigint" ? Number(a) : a)) };
  const t = txStore.getStore();
  return t ? t.execute(stmt) : (await client()).execute(stmt);
}
/** Rows as plain objects (safe to pass to client components). */
const plain = (rs: ResultSet) => rs.rows.map((r) => {
  const o: Record<string, unknown> = {};
  rs.columns.forEach((c, i) => { const v = r[i]; o[c] = typeof v === "bigint" ? Number(v) : v; });
  return o;
});

export async function all<T = Record<string, unknown>>(sql: string, ...p: Param[]): Promise<T[]> {
  return plain(await exec(sql, p)) as T[];
}
export async function one<T = Record<string, unknown>>(sql: string, ...p: Param[]): Promise<T | undefined> {
  return plain(await exec(sql, p))[0] as T | undefined;
}
export async function run(sql: string, ...p: Param[]) {
  const r = await exec(sql, p);
  return { changes: r.rowsAffected, id: r.lastInsertRowid === undefined ? 0 : Number(r.lastInsertRowid) };
}

// Write transactions are queued within this process (SQLite allows one writer) and retried briefly if
// another instance holds the write lock (busy), so concurrent checkouts never fail spuriously.
let queue: Promise<unknown> = Promise.resolve();
const isBusy = (e: unknown) => /SQLITE_BUSY|database is locked/i.test(String((e as { message?: string })?.message ?? e));

async function runTx<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    let t: Transaction | undefined;
    try {
      t = await (await client()).transaction("write");
      const out = await txStore.run(t, fn);
      await t.commit();
      return out;
    } catch (e) {
      if (t) await t.rollback().catch(() => {});
      if (isBusy(e) && attempt < 6) { await new Promise((r) => setTimeout(r, 40 * 2 ** attempt)); continue; }
      throw e;
    } finally {
      t?.close();
    }
  }
}

/** Run fn inside a write transaction; nested calls join the outer one. Throws roll back. */
export function tx<T>(fn: () => Promise<T>): Promise<T> {
  if (txStore.getStore()) return fn();
  const p = queue.then(() => runTx(fn));
  queue = p.catch(() => {});
  return p;
}
