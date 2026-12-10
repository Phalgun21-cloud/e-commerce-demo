"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/server/auth";
import { one, run } from "@/server/db";
import { setSetting } from "@/server/settings";
import { nowIso } from "@/server/util";

const enc = encodeURIComponent;
const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? "").trim().slice(0, max);
// Images may only point at files this site serves (bundled demo images or admin uploads).
const SAFE_IMG = /^\/(images\/[a-z0-9/-]+|uploads\/products\/[a-f0-9]{24})\.webp$/;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
async function audit(actor: string, action: string, detail: string) { await run("INSERT INTO audit_logs(actor,action,detail,at) VALUES(?,?,?,?)", actor, action, detail.slice(0, 300), nowIso()); }
const done = (path: string, ok: string) => { revalidatePath("/", "layout"); redirect(`${path}?ok=${enc(ok)}`); };

// ---------- collections ----------
export async function saveCollectionAction(f: FormData) {
  const u = await requireStaff(["admin"]);
  const id = Number(str(f, "id")) || 0;
  const name = str(f, "name", 80), blurb = str(f, "blurb", 300), image = str(f, "image", 200), sort = Math.trunc(Number(str(f, "sort")) || 0);
  if (name.length < 2) redirect(`/admin/collections?err=${enc("Enter a collection name.")}`);
  if (image && !SAFE_IMG.test(image)) redirect(`/admin/collections?err=${enc("Banner must be an uploaded image or a site image path ending in .webp.")}`);
  if (id) await run("UPDATE collections SET name=?, blurb=?, image=?, sort=? WHERE id=?", name, blurb, image, sort, id);
  else {
    let slug = slugify(str(f, "slug", 60) || name) || "collection"; let n = 2;
    while (await one("SELECT 1 FROM collections WHERE slug=?", slug)) slug = `${slugify(name)}-${n++}`;
    await run("INSERT INTO collections(slug,name,blurb,image,sort) VALUES(?,?,?,?,?)", slug, name, blurb, image, sort);
  }
  await audit(u.email, id ? "collection.update" : "collection.create", name);
  done("/admin/collections", "Collection saved.");
}
export async function deleteCollectionAction(f: FormData) {
  const u = await requireStaff(["admin"]); const id = Number(str(f, "id"));
  await run("DELETE FROM product_collections WHERE collection_id=?", id); await run("DELETE FROM collections WHERE id=?", id);
  await audit(u.email, "collection.delete", `#${id}`);
  done("/admin/collections", "Collection deleted. Products were kept.");
}
export async function assignCollectionAction(f: FormData) {
  const u = await requireStaff(["admin"]); const id = Number(str(f, "id"));
  const ids = f.getAll("products").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  await run("DELETE FROM product_collections WHERE collection_id=?", id);
  for (const pid of ids) await run("INSERT OR IGNORE INTO product_collections(product_id,collection_id) VALUES(?,?)", pid, id);
  await audit(u.email, "collection.assign", `#${id} ${ids.length} products`);
  done(`/admin/collections/${id}`, "Products updated.");
}

// ---------- homepage, brand story, policies ----------
const CONTENT_KEYS: [string, number][] = [["announcement", 600], ["hero_title", 80], ["hero_text", 300], ["campaign_title", 60], ["campaign_text", 400],
  ["story_title", 80], ["story_text", 1500], ["policy_shipping", 5000], ["policy_returns", 5000], ["faq", 6000]];
export async function saveContentAction(f: FormData) {
  const u = await requireStaff(["admin"]);
  for (const [k, max] of CONTENT_KEYS) if (f.has(k)) await setSetting(k, str(f, k, max));
  await audit(u.email, "content.update", "site content");
  done("/admin/content", "Content saved.");
}

// ---------- testimonials (genuine feedback only) ----------
export async function saveTestimonialAction(f: FormData) {
  const u = await requireStaff(["admin"]);
  const id = Number(str(f, "id")) || 0, name = str(f, "name", 60), body = str(f, "body", 600), product = str(f, "product", 80);
  if (name.length < 2 || body.length < 10) redirect(`/admin/content?err=${enc("Add the customer's name and their feedback.")}`);
  if (!f.get("consent")) redirect(`/admin/content?err=${enc("Confirm the customer approved publishing their feedback.")}`);
  if (id) await run("UPDATE testimonials SET name=?, body=?, product=?, approved=? WHERE id=?", name, body, product, f.get("approved") ? 1 : 0, id);
  else await run("INSERT INTO testimonials(name,body,product,approved,sort,created_at) VALUES(?,?,?,1,0,?)", name, body, product, nowIso());
  await audit(u.email, "testimonial.save", name);
  done("/admin/content", "Testimonial saved.");
}
export async function deleteTestimonialAction(f: FormData) {
  const u = await requireStaff(["admin"]); await run("DELETE FROM testimonials WHERE id=?", Number(str(f, "id")));
  await audit(u.email, "testimonial.delete", str(f, "id")); done("/admin/content", "Testimonial removed.");
}

// ---------- Instagram gallery ----------
export async function addGalleryAction(f: FormData) {
  const u = await requireStaff(["admin"]);
  const src = str(f, "src", 200), alt = str(f, "alt", 140), link = str(f, "link", 300);
  if (!SAFE_IMG.test(src)) redirect(`/admin/content?err=${enc("Upload an image first.")}`);
  if (link && !/^https:\/\/(www\.)?instagram\.com\//.test(link)) redirect(`/admin/content?err=${enc("Post link must be an https://instagram.com/ URL.")}`);
  await run("INSERT INTO gallery(src,alt,link,sort,created_at) VALUES(?,?,?,(SELECT COALESCE(MAX(sort),0)+1 FROM gallery),?)", src, alt, link, nowIso());
  await audit(u.email, "gallery.add", src); done("/admin/content", "Image added to the gallery.");
}
export async function deleteGalleryAction(f: FormData) {
  const u = await requireStaff(["admin"]); await run("DELETE FROM gallery WHERE id=?", Number(str(f, "id")));
  await audit(u.email, "gallery.delete", str(f, "id")); done("/admin/content", "Image removed.");
}
export async function moveGalleryAction(f: FormData) {
  await requireStaff(["admin"]);
  const id = Number(str(f, "id")), dir = str(f, "dir") === "up" ? -1 : 1;
  const cur = await one<{ sort: number }>("SELECT sort FROM gallery WHERE id=?", id); if (!cur) redirect("/admin/content");
  const other = await one<{ id: number; sort: number }>(`SELECT id, sort FROM gallery WHERE sort ${dir < 0 ? "<" : ">"} ? ORDER BY sort ${dir < 0 ? "DESC" : "ASC"} LIMIT 1`, cur.sort);
  if (other) { await run("UPDATE gallery SET sort=? WHERE id=?", other.sort, id); await run("UPDATE gallery SET sort=? WHERE id=?", cur.sort, other.id); }
  done("/admin/content", "Gallery order updated.");
}
