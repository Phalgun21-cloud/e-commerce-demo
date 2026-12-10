"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { ProductImage } from "./ProductImage";
import { inr } from "./swatch";
import type { ProductCard as P } from "@/server/catalog";

const SORTS: [string, string][] = [["", "Featured"], ["newest", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["best", "Bestselling"]];

/** Sticky toolbar: count, removable filter chips, sort, grid/list view. Everything stays in the URL. */
export function ShopToolbar({ total, chips }: { total: number; chips: { label: string; href: string }[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const path = usePathname();
  const [pending, start] = useTransition();
  const view = sp.get("view") === "list" ? "list" : "grid";
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v); else p.delete(k);
    p.delete("page");
    start(() => router.push(`${path}?${p.toString()}`, { scroll: false }));
  };
  return (
    <div className="sticky top-14 z-20 -mx-4 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur-[3px] sm:-mx-6 sm:px-6" data-pending={pending || undefined}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => window.dispatchEvent(new Event("ak:filters"))} className="flex h-10 items-center gap-2 border border-line px-3 text-xs uppercase tracking-wider lg:hidden" aria-controls="filters"><SlidersHorizontal size={14} /> Filters</button>
        <p className="mr-auto text-sm text-muted" aria-live="polite">{pending ? "Updating…" : `${total} ${total === 1 ? "product" : "products"}`}</p>
        <label className="sr-only" htmlFor="sort-quick">Sort by</label>
        <select id="sort-quick" value={sp.get("sort") || ""} onChange={(e) => set("sort", e.target.value)} className="field !min-h-10 !w-auto !py-1.5 text-sm">
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <div className="flex rounded-xs border border-line" role="group" aria-label="Layout">
          <button onClick={() => set("view", "")} aria-pressed={view === "grid"} aria-label="Grid view" className={`flex h-10 w-10 items-center justify-center ${view === "grid" ? "bg-ink text-paper" : ""}`}><LayoutGrid size={16} /></button>
          <button onClick={() => set("view", "list")} aria-pressed={view === "list"} aria-label="List view" className={`flex h-10 w-10 items-center justify-center ${view === "list" ? "bg-ink text-paper" : ""}`}><List size={16} /></button>
        </div>
      </div>
      {chips.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Active filters">
          {chips.map((c) => <li key={c.label}><Link href={c.href} scroll={false} className="flex h-9 items-center gap-1.5 rounded-xs bg-linen pl-3 pr-2 text-xs transition hover:bg-clay" aria-label={`Remove filter ${c.label}`}>{c.label}<X size={13} /></Link></li>)}
          <li><Link href={path} scroll={false} className="flex h-9 items-center px-2 text-xs underline">Clear all</Link></li>
        </ul>
      )}
    </div>
  );
}

function ListRow({ p }: { p: P }) {
  return (
    <article className="group grid grid-cols-[110px_1fr] gap-4 rounded-md bg-paper p-3 shadow-card ring-1 ring-line/60 transition hover:shadow-float sm:grid-cols-[160px_1fr_auto] sm:items-center sm:gap-6">
      <Link href={`/products/${p.slug}`} className="relative aspect-[4/5] overflow-hidden rounded-sm bg-linen" aria-label={p.name}>
        <ProductImage images={p.images} hue={p.art_hue} kind={p.art_kind} name={p.name} sizes="160px" className="transition-transform duration-700 group-hover:scale-105" />
      </Link>
      <div>
        <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{p.category_name}</p>
        <h3 className="mt-1 text-xl"><Link href={`/products/${p.slug}`} className="link-draw">{p.name}</Link></h3>
        <p className="mt-1 text-sm">{inr(p.price)}{p.compare_price && p.compare_price > p.price && <span className="ml-2 text-muted line-through">{inr(p.compare_price)}</span>}</p>
        <p className="mt-1 text-xs text-muted">{p.stock <= 0 ? "Sold out" : p.stock <= 5 ? `Only ${p.stock} left` : "In stock"}{p.colours.length > 1 ? ` · ${p.colours.length} colours` : ""}</p>
      </div>
      <Link href={`/products/${p.slug}`} className="btn btn-line col-span-2 sm:col-span-1">View</Link>
    </article>
  );
}

/** Product results with "Load more" that appends the next page without a reload. */
export function ShopGrid({ initial, pages, query, startPage = 1 }: { initial: P[]; pages: number; query: string; startPage?: number }) {
  const sp = useSearchParams();
  const view = sp.get("view") === "list" ? "list" : "grid";
  const [extra, setExtra] = useState<{ q: string; items: P[]; page: number }>({ q: query, items: [], page: startPage });
  const [loading, setLoading] = useState(false);
  const cur = extra.q === query ? extra : { q: query, items: [] as P[], page: startPage };
  const all = [...initial, ...cur.items];
  const more = async () => {
    setLoading(true);
    const p = new URLSearchParams(query); p.set("page", String(cur.page + 1));
    const r = await fetch(`/api/products?${p}`).then((x) => x.json());
    setExtra({ q: query, items: [...cur.items, ...r.products], page: cur.page + 1 });
    setLoading(false);
  };
  return (
    <div>
      {view === "list" ? (
        <div className="space-y-3">{all.map((p, i) => <div key={p.id} className={i >= initial.length ? "fade-up" : ""}><ListRow p={p} /></div>)}</div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:gap-x-6">
          {all.map((p, i) => <div key={p.id} className={i >= initial.length ? "fade-up" : ""} style={i >= initial.length ? { animationDelay: `${(i - initial.length) * 40}ms` } : undefined}><ProductCard p={p} priority={i < 3} /></div>)}
          {loading && Array.from({ length: 3 }).map((_, i) => <div key={`s${i}`} aria-hidden="true"><div className="skeleton aspect-[4/5] rounded-sm" /><div className="skeleton mt-3 h-3 w-1/3" /><div className="skeleton mt-2 h-5 w-3/4" /></div>)}
        </div>
      )}
      {cur.page < pages && (
        <div className="mt-12 flex flex-col items-center gap-3">
          <p className="text-xs text-muted">Showing {all.length} products</p>
          <button onClick={more} disabled={loading} className="btn btn-line min-w-48">{loading ? "Loading…" : "Load more"}</button>
        </div>
      )}
    </div>
  );
}
