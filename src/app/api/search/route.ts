import { categories, listProducts } from "@/server/catalog";

// GET ?q= -> live suggestions: matching categories and up to 6 products.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (q.length < 2) return Response.json({ categories: [], products: [] });
  const lc = q.toLowerCase();
  const cats = (await categories()).filter((c) => c.name.toLowerCase().includes(lc) || c.slug.includes(lc)).slice(0, 4).map((c) => ({ name: c.name, slug: c.slug, department: c.department }));
  const products = (await listProducts({ q, pageSize: 6 })).products.map((p) => ({ name: p.name, slug: p.slug, price: p.price, category: p.category_name, image: p.images[0]?.src ?? null }));
  return Response.json({ categories: cats, products }, { headers: { "Cache-Control": "no-store" } });
}
