import { all, one } from "./db.ts";
import { getProductImages, type ProductImage } from "./images.ts";

export interface ProductCard {
  id: number; slug: string; name: string; price: number; compare_price: number | null; category_name: string; category_slug: string;
  art_hue: number; art_kind: string; stock: number; sold: number; featured: number; created_at: string; colours: string[];
  images: ProductImage[]; firstVariant: number | null; variantCount: number;
  department: "ethnic" | "western"; occasions: string; style: string; custom_stitching: number; is_demo: number;
  /** All variants (size x colour), for hover quick-add by size. */
  variants: { id: number; label: string; colour: string; stock: number }[];
}

const BASE = `
SELECT p.id, p.slug, p.name, p.price, p.compare_price, p.art_hue, p.art_kind, p.featured, p.created_at, p.images, p.department, p.occasions, p.style, p.custom_stitching, p.is_demo,
  (SELECT MIN(v.id) FROM variants v WHERE v.product_id=p.id AND v.stock>0) AS firstVariant,
  (SELECT COUNT(*) FROM variants v WHERE v.product_id=p.id) AS variantCount,
  c.name AS category_name, c.slug AS category_slug,
  (SELECT COALESCE(SUM(stock),0) FROM variants v WHERE v.product_id=p.id) AS stock,
  (SELECT COALESCE(SUM(oi.qty),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id
     WHERE oi.product_id=p.id AND o.status NOT IN ('cancelled','returned')) AS sold
FROM products p JOIN categories c ON c.id=p.category_id
WHERE p.published=1 AND p.archived=0`;

type Row = Omit<ProductCard, "colours" | "images" | "variants"> & { images: string };
async function withColours(rows: Row[]): Promise<ProductCard[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const vs = await all<{ id: number; product_id: number; label: string; colour: string; stock: number }>(
    `SELECT id, product_id, label, colour, stock FROM variants WHERE product_id IN (${ids.map(() => "?").join(",")}) ORDER BY id`, ...ids);
  const colours = new Map<number, string[]>();
  const variants = new Map<number, ProductCard["variants"]>();
  for (const v of vs) {
    const c = colours.get(v.product_id) || [];
    if (v.colour && !c.includes(v.colour)) colours.set(v.product_id, [...c, v.colour]);
    variants.set(v.product_id, [...(variants.get(v.product_id) || []), { id: v.id, label: v.label, colour: v.colour, stock: v.stock }]);
  }
  return rows.map((r) => ({ ...r, colours: colours.get(r.id) || [], variants: variants.get(r.id) || [], images: getProductImages(r.slug, r.images, r.name).slice(0, 4) }));
}

export interface ListOpts {
  q?: string; category?: string; collection?: string; sort?: string; maxPrice?: number; minPrice?: number;
  inStock?: boolean; colour?: string; page?: number; pageSize?: number; featured?: boolean;
  department?: string; occasion?: string; style?: string; size?: string; isNew?: boolean; customStitching?: boolean;
}

export async function listProducts(o: ListOpts = {}) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (o.q) { where.push("(p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)"); const l = `%${o.q.replace(/[%_]/g, "")}%`; params.push(l, l, l); }
  if (o.category) { where.push("c.slug=?"); params.push(o.category); }
  if (o.collection) { where.push("p.id IN (SELECT product_id FROM product_collections pc JOIN collections co ON co.id=pc.collection_id WHERE co.slug=?)"); params.push(o.collection); }
  if (o.maxPrice) { where.push("p.price<=?"); params.push(o.maxPrice); }
  if (o.minPrice) { where.push("p.price>=?"); params.push(o.minPrice); }
  if (o.colour) { where.push("p.id IN (SELECT product_id FROM variants WHERE colour=?)"); params.push(o.colour); }
  if (o.featured) where.push("p.featured=1");
  if (o.department === "ethnic" || o.department === "western") { where.push("p.department=?"); params.push(o.department); }
  if (o.occasion === "any-occasion") where.push("(p.occasions LIKE '%Party%')");
  else if (o.occasion) { where.push("(',' || p.occasions || ',') LIKE ?"); params.push(`%,${o.occasion.replace(/[%_,]/g, "")},%`); }
  if (o.style) { where.push("p.style=?"); params.push(o.style); }
  if (o.size) { where.push("p.id IN (SELECT product_id FROM variants WHERE label=? AND stock>0)"); params.push(o.size); }
  if (o.customStitching) where.push("p.custom_stitching=1");
  if (o.isNew) { where.push("p.created_at >= ?"); params.push(new Date(Date.now() - 45 * 86400_000).toISOString()); }
  let sql = BASE + (where.length ? " AND " + where.join(" AND ") : "");
  if (o.inStock) sql = `SELECT * FROM (${sql}) WHERE stock>0`;
  const order: Record<string, string> = {
    newest: "created_at DESC, id DESC", "price-asc": "price ASC", "price-desc": "price DESC", best: "sold DESC, id ASC",
  };
  const orderBy = order[o.sort || ""] || "featured DESC, id ASC";
  const total = (await one<{ n: number }>(`SELECT COUNT(*) n FROM (${sql})`, ...params))?.n ?? 0;
  const pageSize = Math.min(o.pageSize || 12, 48);
  const page = Math.max(1, o.page || 1);
  const rows = await all<Row>(`SELECT * FROM (${sql}) ORDER BY ${orderBy} LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize);
  return { products: await withColours(rows), total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getProduct(slug: string) {
  const p = await one<{
    id: number; slug: string; name: string; description: string; specs: string; price: number; compare_price: number | null;
    gst_rate: number; art_hue: number; art_kind: string; category_name: string; category_slug: string; category_id: number; images: string;
    department: string; occasions: string; style: string; custom_stitching: number;
  }>(`SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p JOIN categories c ON c.id=p.category_id
      WHERE p.slug=? AND p.published=1 AND p.archived=0`, slug);
  if (!p) return null;
  const variants = await all<{ id: number; sku: string; label: string; colour: string; stock: number }>(
    "SELECT id, sku, label, colour, stock FROM variants WHERE product_id=? ORDER BY id", p.id);
  const reviews = await all<{ author: string; rating: number; body: string; created_at: string }>(
    "SELECT author, rating, body, created_at FROM reviews WHERE product_id=? AND approved=1 ORDER BY id DESC", p.id);
  let specs: [string, string][] = [];
  try { specs = JSON.parse(p.specs); } catch { /* ignore malformed specs */ }
  return { ...p, specs, variants, reviews, images: getProductImages(p.slug, p.images, p.name) };
}

export interface Cat { id: number; slug: string; name: string; department: "ethnic" | "western"; intro: string; count: number; image: string | null }
export const categories = async (): Promise<Cat[]> => (await all<Omit<Cat, "image"> & { img: string | null }>(
  `SELECT c.id, c.slug, c.name, c.department, c.intro,
     (SELECT COUNT(*) FROM products p WHERE p.category_id=c.id AND p.published=1 AND p.archived=0) AS count,
     (SELECT p.images FROM products p WHERE p.category_id=c.id AND p.published=1 AND p.archived=0 ORDER BY p.featured DESC, p.id LIMIT 1) AS img
   FROM categories c ORDER BY c.sort, c.id`)).map((c) => { let image: string | null = null; try { image = JSON.parse(c.img || "[]")[0]?.src ?? null; } catch { /* none */ } return { ...c, image }; });
export interface Coll { id: number; slug: string; name: string; blurb: string; image: string; sort: number }
export const collections = async () => await all<Coll>("SELECT id, slug, name, blurb, image, sort FROM collections ORDER BY sort, id");
export const allSizes = async () => {
  const order = ["XS", "S", "M", "L", "XL", "XXL", "Free size", "Custom"];
  return (await all<{ label: string }>("SELECT DISTINCT label FROM variants v JOIN products p ON p.id=v.product_id WHERE p.published=1 AND p.archived=0")).map((r) => r.label).sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99);
};
export const OCCASIONS = ["Everyday", "Casual Chic", "Party", "Office Wear", "Vacation"] as const;
export const STYLES = ["Streetwear", "Minimal", "Contemporary", "Statement", "Indo-Western", "Traditional", "Boho"] as const;
export const allColours = async () => (await all<{ colour: string }>("SELECT DISTINCT colour FROM variants WHERE colour<>'' ORDER BY colour")).map((r) => r.colour);

export async function related(productId: number, categoryId: number, limit = 8) {
  const rows = await all<Row>(`${BASE} AND p.category_id=? AND p.id<>? ORDER BY p.featured DESC, p.id LIMIT ?`, categoryId, productId, limit);
  return withColours(rows);
}
export async function productsByIds(ids: number[]) {
  if (!ids.length) return [];
  const rows = await all<Row>(`${BASE} AND p.id IN (${ids.map(() => "?").join(",")})`, ...ids);
  return withColours(rows);
}

/** Products from other categories, for "Complete the look". */
export async function complementary(productId: number, categoryId: number, limit = 8) {
  const rows = await all<Row>(`${BASE} AND p.category_id<>? AND p.id<>? ORDER BY p.featured DESC, p.id LIMIT ?`, categoryId, productId, limit);
  return withColours(rows);
}
