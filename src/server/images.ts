import fs from "node:fs";
import path from "node:path";
import { asset } from "../lib/assets.ts";

export interface ProductImage { src: string; alt: string; w: number; h: number; blur?: string }

const PUBLIC = () => path.join(/* turbopackIgnore: true */ process.cwd(), "public");
/** Only site-local image paths we created are allowed; never remote URLs or traversal. */
export const SAFE_SRC = /^\/(images\/products|uploads\/products)\/[a-z0-9][a-z0-9-]*\.(webp|jpg|jpeg|png|avif)$/;

const UPLOADS = () => process.env.UPLOAD_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "data", "uploads", "products");
// Bundled photos are listed in the build-time manifest (src/generated/images.json). Check that first:
// on serverless hosts public/ is served from the CDN and is not on the function's filesystem.
const exists = (src: string) => {
  if (!SAFE_SRC.test(src)) return false;
  if (src.startsWith("/uploads/products/")) return fs.existsSync(path.join(UPLOADS(), path.basename(src)));
  return Boolean(asset(src)) || fs.existsSync(path.join(PUBLIC(), src));
};

export function parseImages(raw: string | null | undefined): { src: string; alt: string; w?: number; h?: number }[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => x && typeof x.src === "string").map((x) => ({ src: String(x.src), alt: String(x.alt || ""), w: Number(x.w) || undefined, h: Number(x.h) || undefined })) : [];
  } catch { return []; }
}

const enrich = (i: { src: string; alt: string; w?: number; h?: number }): ProductImage => {
  const m = asset(i.src);
  return { src: i.src, alt: i.alt, w: m?.w ?? i.w ?? 1200, h: m?.h ?? i.h ?? 1500, blur: m?.b };
};

/**
 * Real product images, in display order:
 * 1. images saved on the product (admin uploads or seed), keeping only files that exist on disk;
 * 2. otherwise files named public/images/products/<slug>-1..4.(webp|jpg|png);
 * 3. otherwise [] and the UI renders the generated ProductArt fallback, so a slot is never broken.
 */
export function getProductImages(slug: string, raw?: string | null, name = ""): ProductImage[] {
  const saved = parseImages(raw).filter((i) => exists(i.src));
  if (saved.length) return saved.slice(0, 8).map(enrich);
  const found: ProductImage[] = [];
  for (let n = 1; n <= 4; n++) {
    for (const ext of ["webp", "jpg", "png"]) {
      const src = `/images/products/${slug}-${n}.${ext}`;
      if (exists(src)) { found.push(enrich({ src, alt: `${name || slug}, photo ${n}` })); break; }
    }
  }
  return found;
}

