import { getProduct } from "@/server/catalog";

// Public product details for the quick-view modal (same data the product page shows).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const p = await getProduct((await params).slug);
  if (!p) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({
    id: p.id, slug: p.slug, name: p.name, description: p.description, price: p.price, compare_price: p.compare_price,
    category_name: p.category_name, art_hue: p.art_hue, art_kind: p.art_kind, images: p.images,
    variants: p.variants.map((v) => ({ id: v.id, label: v.label, colour: v.colour, stock: v.stock })),
  });
}
