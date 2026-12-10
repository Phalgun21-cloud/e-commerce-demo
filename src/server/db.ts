import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SCHEMA = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, phone TEXT,
  password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS collections(id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, blurb TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  specs TEXT NOT NULL DEFAULT '[]', category_id INTEGER NOT NULL REFERENCES categories(id),
  price INTEGER NOT NULL CHECK(price>=0), compare_price INTEGER, gst_rate INTEGER NOT NULL DEFAULT 18,
  featured INTEGER NOT NULL DEFAULT 0, published INTEGER NOT NULL DEFAULT 1, archived INTEGER NOT NULL DEFAULT 0,
  art_hue INTEGER NOT NULL DEFAULT 20, art_kind TEXT NOT NULL DEFAULT 'palette', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS product_collections(
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  PRIMARY KEY(product_id, collection_id));
CREATE TABLE IF NOT EXISTS variants(
  id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE NOT NULL, label TEXT NOT NULL, colour TEXT NOT NULL DEFAULT '',
  stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0), low_stock INTEGER NOT NULL DEFAULT 5);
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY, number TEXT UNIQUE NOT NULL, user_id INTEGER REFERENCES users(id),
  email TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL,
  subtotal INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0, shipping INTEGER NOT NULL DEFAULT 0,
  cod_fee INTEGER NOT NULL DEFAULT 0, tax INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL,
  payment_method TEXT NOT NULL, payment_status TEXT NOT NULL, status TEXT NOT NULL,
  coupon_code TEXT, gateway_order_id TEXT, gateway_payment_id TEXT,
  idem_key TEXT UNIQUE, access_token TEXT NOT NULL, stock_restored INTEGER NOT NULL DEFAULT 0,
  tracking_courier TEXT, tracking_awb TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE TABLE IF NOT EXISTS order_items(
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id INTEGER NOT NULL, product_id INTEGER NOT NULL, name TEXT NOT NULL, variant_label TEXT NOT NULL,
  sku TEXT NOT NULL, qty INTEGER NOT NULL CHECK(qty>0), unit_price INTEGER NOT NULL, gst_rate INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS order_history(
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status TEXT, to_status TEXT NOT NULL, actor TEXT NOT NULL, note TEXT, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS order_notes(
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  author TEXT NOT NULL, body TEXT NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inventory_tx(
  id INTEGER PRIMARY KEY, variant_id INTEGER NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL, reason TEXT NOT NULL, ref TEXT, actor TEXT NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS coupons(
  id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, type TEXT NOT NULL CHECK(type IN ('percent','fixed')),
  value INTEGER NOT NULL, min_order INTEGER NOT NULL DEFAULT 0, max_discount INTEGER,
  expires_at TEXT, usage_limit INTEGER, used INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS enquiries(
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, phone TEXT, email TEXT,
  message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit_logs(id INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reviews(
  id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  author TEXT NOT NULL, rating INTEGER NOT NULL, body TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS newsletter(email TEXT PRIMARY KEY, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS addresses(
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, label TEXT NOT NULL DEFAULT 'Home',
  name TEXT NOT NULL, phone TEXT NOT NULL, line1 TEXT NOT NULL, line2 TEXT NOT NULL DEFAULT '', city TEXT NOT NULL, state TEXT NOT NULL, pin TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS password_resets(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS testimonials(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, body TEXT NOT NULL, product TEXT NOT NULL DEFAULT '', approved INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS gallery(id INTEGER PRIMARY KEY, src TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
`;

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
  const add = (table: string, col: string, def: string) => { if (!has(table, col)) d.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`); };
  // products.images: JSON array of { src, alt, w?, h? }. Empty array means "use files on disk or generated art".
  add("products", "images", "TEXT NOT NULL DEFAULT '[]'");
  add("products", "department", "TEXT NOT NULL DEFAULT 'ethnic'");       // ethnic | western
  add("products", "occasions", "TEXT NOT NULL DEFAULT ''");              // comma list, e.g. "Festive,Wedding Guest"
  add("products", "style", "TEXT NOT NULL DEFAULT ''");                  // e.g. Traditional, Contemporary, Minimal
  add("products", "custom_stitching", "INTEGER NOT NULL DEFAULT 0");
  add("products", "is_demo", "INTEGER NOT NULL DEFAULT 1");
  add("categories", "department", "TEXT NOT NULL DEFAULT 'ethnic'");
  add("categories", "intro", "TEXT NOT NULL DEFAULT ''");
  add("collections", "image", "TEXT NOT NULL DEFAULT ''");
  add("collections", "sort", "INTEGER NOT NULL DEFAULT 0");
  add("orders", "billing", "TEXT");
  add("orders", "delivery_method", "TEXT NOT NULL DEFAULT 'standard'");
  add("orders", "is_demo", "INTEGER NOT NULL DEFAULT 0");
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
