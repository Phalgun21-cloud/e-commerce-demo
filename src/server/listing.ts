import type { ListOpts } from "./catalog.ts";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) || "").slice(0, 80);

/** Filters a shopper can change (all URL-driven). */
export const FILTER_KEYS = ["q", "category", "collection", "department", "occasion", "style", "size", "colour", "min", "max", "stock", "sort", "new", "custom"] as const;

/** Merge URL filters with a page's fixed base filters (e.g. department=ethnic) into ListOpts + a canonical query string. */
export function parseListing(sp: SP, base: Partial<Record<(typeof FILTER_KEYS)[number], string>> = {}) {
  const v: Record<string, string> = {};
  // The price radio sends "min-max"; expand it into separate min/max filters.
  const price = one(sp.price);
  const [pmin, pmax] = /^\d*-\d*$/.test(price) ? price.split("-") : ["", ""];
  const merged: SP = { ...sp, min: one(sp.min) || pmin, max: one(sp.max) || pmax };
  for (const k of FILTER_KEYS) { const x = base[k] ?? one(merged[k]); if (x) v[k] = x; }
  const opts: ListOpts = {
    q: v.q, category: v.category, collection: v.collection, department: v.department, occasion: v.occasion, style: v.style, size: v.size, colour: v.colour,
    minPrice: Number(v.min) || undefined, maxPrice: Number(v.max) || undefined, inStock: v.stock === "1", sort: v.sort, isNew: v.new === "1",
    customStitching: v.custom === "1",
  };
  const query = new URLSearchParams(v).toString();
  return { opts, values: v, query };
}
