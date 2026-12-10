import { listProducts, productsByIds } from "@/server/catalog";
import { parseListing } from "@/server/listing";

// GET ?ids=1,2,3 -> those products (recently viewed); otherwise a filtered page (shop "Load more").
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  if (sp.has("ids")) {
    const ids = (sp.get("ids") || "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 24);
    return Response.json(await productsByIds(ids));
  }
  const { opts } = parseListing(Object.fromEntries(sp));
  const r = await listProducts({ ...opts, page: Math.max(1, Number(sp.get("page")) || 1), pageSize: 12 });
  return Response.json(r);
}
