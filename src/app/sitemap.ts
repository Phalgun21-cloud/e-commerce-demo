import type { MetadataRoute } from "next";
import { all } from "@/server/db";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const statics = ["", "/collections", "/collections/all", "/shop", "/collections/western", "/collections/streetwear", "/collections/essentials", "/collections/new-arrivals", "/collections/bestsellers", "/collections/occasion-wear",
    "/size-guide", "/about", "/contact", "/faq", "/shipping-policy", "/returns-policy", "/privacy-policy", "/terms"].map((p) => ({ url: site + p }));
  const lists = [...(await all<{ slug: string }>("SELECT slug FROM categories")), ...(await all<{ slug: string }>("SELECT slug FROM collections"))].map((c) => ({ url: `${site}/collections/${c.slug}` }));
  const products = (await all<{ slug: string }>("SELECT slug FROM products WHERE published=1 AND archived=0")).map((p) => ({ url: `${site}/products/${p.slug}` }));
  return [...statics, ...lists, ...products];
}
