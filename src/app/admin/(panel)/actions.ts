"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/server/auth";
import { all, one, run, tx } from "@/server/db";
import { addNote, adjustStock, changeStatus, refundOrder, setTracking, STATUSES, type OrderStatus } from "@/server/orders";
import { SETTING_DEFAULTS, setSetting } from "@/server/settings";
import { nowIso } from "@/server/util";
import { SAFE_SRC } from "@/server/images";
import { OCCASIONS, STYLES } from "@/server/catalog";

const enc = encodeURIComponent;
async function audit(actor: string, action: string, detail: string) {
  await run("INSERT INTO audit_logs(actor,action,detail,at) VALUES(?,?,?,?)", actor, action, detail.slice(0, 500), nowIso());
}
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(str(f, k));

// ---------- orders (admin + staff) ----------
export async function updateStatusAction(f: FormData) {
  const u = await requireStaff();
  const id = num(f, "orderId"); const to = str(f, "to") as OrderStatus;
  const r = (STATUSES as readonly string[]).includes(to) ? await changeStatus(id, to, u.email, str(f, "note") || undefined) : { ok: false as const, error: "Unknown status." };
  if (r.ok) await audit(u.email, "order.status", `#${id} -> ${to}`);
  // Quick actions on the orders list send `back` so the user stays on the list.
  const back = str(f, "back");
  const base = back.startsWith("/admin/orders") && !back.includes("//") ? back : `/admin/orders/${id}`;
  redirect(`${base}${base.includes("?") ? "&" : "?"}${r.ok ? "ok=" + enc(back ? `Order moved to ${to}.` : "Status updated.") : "err=" + enc(r.error)}`);
}

/** Fulfilment board move. Returns a result instead of redirecting so the board can update in place. */
export async function moveOrderAction(orderId: number, to: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const u = await requireStaff();
  if (!(STATUSES as readonly string[]).includes(to)) return { ok: false, error: "Unknown status." };
  const r = await changeStatus(Number(orderId), to as OrderStatus, u.email, "Moved on fulfilment board");
  if (!r.ok) return { ok: false, error: r.error };
  await audit(u.email, "order.status", `#${orderId} -> ${to} (board)`);
  revalidatePath("/admin/orders/board");
  return { ok: true };
}
export async function addNoteAction(f: FormData) {
  const u = await requireStaff(); const id = num(f, "orderId");
  await addNote(id, u.email, str(f, "body"));
  redirect(`/admin/orders/${id}?ok=${enc("Note added.")}`);
}
export async function trackingAction(f: FormData) {
  const u = await requireStaff(); const id = num(f, "orderId");
  if (!str(f, "awb")) redirect(`/admin/orders/${id}?err=${enc("Enter a tracking number.")}`);
  await setTracking(id, str(f, "courier") || "Courier", str(f, "awb"));
  await audit(u.email, "order.tracking", `#${id}`);
  redirect(`/admin/orders/${id}?ok=${enc("Tracking saved.")}`);
}
export async function refundAction(f: FormData) {
  const u = await requireStaff(["admin"]); const id = num(f, "orderId");
  const r = await refundOrder(id, u.email);
  if (r.ok) await audit(u.email, "order.refund", `#${id}`);
  redirect(`/admin/orders/${id}?${r.ok ? "ok=" + enc("Refund issued.") : "err=" + enc(r.error)}`);
}

// ---------- inventory (admin + staff) ----------
export async function adjustStockAction(f: FormData) {
  const u = await requireStaff();
  const r = await adjustStock(num(f, "variantId"), Math.trunc(num(f, "delta")), str(f, "reason") || "manual_adjustment", u.email);
  if (r.ok) await audit(u.email, "stock.adjust", `variant ${str(f, "variantId")} ${str(f, "delta")}`);
  redirect(`/admin/inventory?${r.ok ? "ok=" + enc("Stock updated.") : "err=" + enc(r.error)}${str(f, "q") ? "&q=" + enc(str(f, "q")) : ""}`);
}

export async function enquiryStatusAction(f: FormData) {
  const u = await requireStaff();
  const status = str(f, "status") === "done" ? "done" : "new";
  await run("UPDATE enquiries SET status=? WHERE id=?", status, num(f, "id"));
  await audit(u.email, "enquiry.status", `${str(f, "id")} ${status}`);
  redirect("/admin/enquiries");
}

// ---------- products (admin) ----------
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(3000),
  category_id: z.coerce.number().int().positive(),
  price: z.coerce.number().int().min(1).max(1_000_000),
  compare_price: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).nullable()),
  gst_rate: z.coerce.number().int().refine((n) => [0, 5, 12, 18, 28].includes(n), "Choose a valid GST rate"),
  art_kind: z.enum(["palette", "brush", "canvas", "frame", "resin", "kit"]),
  art_hue: z.coerce.number().int().min(0).max(360),
});

export async function saveProductAction(f: FormData) {
  const u = await requireStaff(["admin"]);
  const id = num(f, "id") || 0;
  const back = id ? `/admin/products/${id}` : "/admin/products/new";
  const parsed = productSchema.safeParse(Object.fromEntries(f));
  if (!parsed.success) redirect(`${back}?err=${enc(parsed.error.issues[0].message)}`);
  const d = parsed.data;
  if (d.compare_price !== null && d.compare_price <= d.price) redirect(`${back}?err=${enc("Compare-at price must be higher than the price.")}`);
  const specs = str(f, "specs").split("\n").map((l) => l.split(":")).filter((p) => p.length >= 2 && p[0].trim()).map((p) => [p[0].trim(), p.slice(1).join(":").trim()]);
  const featured = f.get("featured") ? 1 : 0, published = f.get("published") ? 1 : 0;
  const department = str(f, "department") === "western" ? "western" : "ethnic";
  const occasions = f.getAll("occasions").map(String).filter((o) => (OCCASIONS as readonly string[]).includes(o)).join(",");
  const style = (STYLES as readonly string[]).includes(str(f, "style")) ? str(f, "style") : "";
  const customStitching = f.get("custom_stitching") ? 1 : 0;
  const cols = f.getAll("collections").map(Number).filter((n) => Number.isInteger(n));
  // Images: only site-local paths we produced (uploads or bundled photos). Absent field (no JS) = leave unchanged.
  let images: string | null = null;
  if (f.has("images")) {
    const imgSchema = z.array(z.object({ src: z.string().regex(SAFE_SRC, "Invalid image path"), alt: z.string().trim().max(140), w: z.number().int().positive().max(10000).optional(), h: z.number().int().positive().max(10000).optional() })).max(8, "Up to 8 images per product");
    let raw: unknown = [];
    try { raw = JSON.parse(str(f, "images") || "[]"); } catch { redirect(`${back}?err=${enc("Could not read the image list.")}`); }
    const pi = imgSchema.safeParse(raw);
    if (!pi.success) redirect(`${back}?err=${enc(pi.error.issues[0].message)}`);
    images = JSON.stringify(pi.data);
  }
  let pid = id;
  try {
    await tx(async () => {
      if (id) {
        const r = await run(`UPDATE products SET name=?,description=?,specs=?,category_id=?,price=?,compare_price=?,gst_rate=?,featured=?,published=?,art_kind=?,art_hue=? WHERE id=? AND archived=0`,
          d.name, d.description, JSON.stringify(specs), d.category_id, d.price, d.compare_price, d.gst_rate, featured, published, d.art_kind, d.art_hue, id);
        if (r.changes !== 1) throw new Error("Product not found.");
        if (images !== null) await run("UPDATE products SET images=? WHERE id=?", images, id);
        await run("UPDATE products SET department=?, occasions=?, style=?, custom_stitching=? WHERE id=?", department, occasions, style, customStitching, id);
      } else {
        let slug = slugify(d.name) || "product"; let n = 2;
        while (await one("SELECT 1 FROM products WHERE slug=?", slug)) slug = `${slugify(d.name)}-${n++}`;
        pid = (await run(`INSERT INTO products(slug,name,description,specs,category_id,price,compare_price,gst_rate,featured,published,art_kind,art_hue,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          slug, d.name, d.description, JSON.stringify(specs), d.category_id, d.price, d.compare_price, d.gst_rate, featured, published, d.art_kind, d.art_hue, nowIso())).id;
        if (images !== null) await run("UPDATE products SET images=? WHERE id=?", images, pid);
        await run("UPDATE products SET department=?, occasions=?, style=?, custom_stitching=?, is_demo=0 WHERE id=?", department, occasions, style, customStitching, pid);
      }
      await run("DELETE FROM product_collections WHERE product_id=?", pid);
      for (const c of cols) await run("INSERT OR IGNORE INTO product_collections(product_id,collection_id) VALUES(?,?)", pid, c);
      // existing variants: label/colour only (stock goes through Inventory so every change is logged)
      for (const v of await all<{ id: number }>("SELECT id FROM variants WHERE product_id=?", pid)) {
        const label = str(f, `v_${v.id}_label`);
        if (label) await run("UPDATE variants SET label=?, colour=?, low_stock=? WHERE id=?", label.slice(0, 60), str(f, `v_${v.id}_colour`).slice(0, 40), Math.max(0, Math.trunc(num(f, `v_${v.id}_low`)) || 5), v.id);
      }
      for (let i = 0; i < 4; i++) {
        const label = str(f, `nv_${i}_label`); if (!label) continue;
        const stock = Math.max(0, Math.trunc(num(f, `nv_${i}_stock`)) || 0);
        let k = ((await one<{ n: number }>("SELECT COUNT(*) n FROM variants WHERE product_id=?", pid))?.n ?? 0) + 1;
        let sku = `AK-${String(pid).padStart(3, "0")}-${k}`;
        while (await one("SELECT 1 FROM variants WHERE sku=?", sku)) sku = `AK-${String(pid).padStart(3, "0")}-${++k}`;
        const v = await run("INSERT INTO variants(sku,product_id,label,colour,stock) VALUES(?,?,?,?,?)", sku, pid, label.slice(0, 60), str(f, `nv_${i}_colour`).slice(0, 40), stock);
        await run("INSERT INTO inventory_tx(variant_id,delta,reason,ref,actor,at) VALUES(?,?,?,?,?,?)", v.id, stock, "opening_stock", null, u.email, nowIso());
      }
    });
  } catch (e) { redirect(`${back}?err=${enc(e instanceof Error ? e.message : "Could not save.")}`); }
  await audit(u.email, id ? "product.update" : "product.create", `#${pid} ${d.name}`);
  redirect(`/admin/products/${pid}?ok=${enc("Saved.")}`);
}

export async function archiveProductAction(f: FormData) {
  const u = await requireStaff(["admin"]); const id = num(f, "id");
  // Archived instead of hard-deleted so past orders keep their product references.
  await run("UPDATE products SET archived=1, published=0 WHERE id=?", id);
  await audit(u.email, "product.archive", `#${id}`);
  redirect(`/admin/products?ok=${enc("Product archived and hidden from the store.")}`);
}

// ---------- coupons (admin) ----------
const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Code must be 3-20 letters or numbers"),
  type: z.enum(["percent", "fixed"]),
  value: z.coerce.number().int().min(1),
  min_order: z.coerce.number().int().min(0).default(0),
  max_discount: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).nullable()),
  expires: z.string().optional(),
  usage_limit: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).nullable()),
});
export async function createCouponAction(f: FormData) {
  const u = await requireStaff(["admin"]);
  const p = couponSchema.safeParse(Object.fromEntries(f));
  if (!p.success) redirect(`/admin/coupons?err=${enc(p.error.issues[0].message)}`);
  const c = p.data;
  if (c.type === "percent" && c.value > 90) redirect(`/admin/coupons?err=${enc("Percentage cannot exceed 90.")}`);
  if (await one("SELECT 1 FROM coupons WHERE code=?", c.code)) redirect(`/admin/coupons?err=${enc("That code already exists.")}`);
  const exp = c.expires ? new Date(c.expires + "T23:59:59+05:30").toISOString() : null;
  await run("INSERT INTO coupons(code,type,value,min_order,max_discount,expires_at,usage_limit,active) VALUES(?,?,?,?,?,?,?,1)", c.code, c.type, c.value, c.min_order, c.max_discount, exp, c.usage_limit);
  await audit(u.email, "coupon.create", c.code);
  redirect(`/admin/coupons?ok=${enc("Coupon created.")}`);
}
export async function toggleCouponAction(f: FormData) {
  const u = await requireStaff(["admin"]); const id = num(f, "id");
  await run("UPDATE coupons SET active = 1 - active WHERE id=?", id);
  await audit(u.email, "coupon.toggle", `#${id}`);
  redirect("/admin/coupons");
}

// ---------- settings (admin) ----------
const NUMERIC = ["free_shipping_above", "flat_shipping", "cod_fee", "cod_max_order"];
const TEXT = ["store_name", "contact_email", "contact_phone", "whatsapp_number", "instagram_url", "gstin"];
export async function saveSettingsAction(f: FormData) {
  const u = await requireStaff(["admin"]);
  for (const k of NUMERIC) { const n = num(f, k); if (!Number.isFinite(n) || n < 0 || n > 1_000_000) redirect(`/admin/settings?err=${enc(`Invalid value for ${k.replace(/_/g, " ")}`)}`); }
  const wa = str(f, "whatsapp_number").replace(/\D/g, "");
  if (wa && (wa.length < 10 || wa.length > 15)) redirect(`/admin/settings?err=${enc("WhatsApp number must include the country code, e.g. 919876543210.")}`);
  const ig = str(f, "instagram_url");
  if (ig && !/^https?:\/\//.test(ig)) redirect(`/admin/settings?err=${enc("Instagram link must start with https://")}`);
  for (const k of TEXT) if (k in SETTING_DEFAULTS) await setSetting(k, k === "whatsapp_number" ? wa : str(f, k).slice(0, 160));
  for (const k of NUMERIC) await setSetting(k, String(Math.trunc(num(f, k))));
  await setSetting("cod_enabled", f.get("cod_enabled") ? "1" : "0");
  await setSetting("online_enabled", f.get("online_enabled") ? "1" : "0");
  await audit(u.email, "settings.update", "store settings");
  redirect(`/admin/settings?ok=${enc("Settings saved.")}`);
}
