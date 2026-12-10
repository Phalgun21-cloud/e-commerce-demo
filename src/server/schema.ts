/** Database schema and additive migrations, shared by the app (async, libSQL) and the seed script (node:sqlite). */
export const SCHEMA = `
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

/** [table, column, definition]: added when missing, for databases created by older versions. */
export const MIGRATIONS: [string, string, string][] = [
  ["products", "images", "TEXT NOT NULL DEFAULT '[]'"],
  ["products", "department", "TEXT NOT NULL DEFAULT 'ethnic'"],
  ["products", "occasions", "TEXT NOT NULL DEFAULT ''"],
  ["products", "style", "TEXT NOT NULL DEFAULT ''"],
  ["products", "custom_stitching", "INTEGER NOT NULL DEFAULT 0"],
  ["products", "is_demo", "INTEGER NOT NULL DEFAULT 1"],
  ["categories", "department", "TEXT NOT NULL DEFAULT 'ethnic'"],
  ["categories", "intro", "TEXT NOT NULL DEFAULT ''"],
  ["collections", "image", "TEXT NOT NULL DEFAULT ''"],
  ["collections", "sort", "INTEGER NOT NULL DEFAULT 0"],
  ["orders", "billing", "TEXT"],
  ["orders", "delivery_method", "TEXT NOT NULL DEFAULT 'standard'"],
  ["orders", "is_demo", "INTEGER NOT NULL DEFAULT 0"],
];
