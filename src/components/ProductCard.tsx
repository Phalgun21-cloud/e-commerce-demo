"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { Heart, Plus } from "lucide-react";
import { useCart } from "./CartProvider";
import { ProductImage } from "./ProductImage";
import { inr, swatch } from "./swatch";
import type { ProductCard as P } from "@/server/catalog";

const QuickView = dynamic(() => import("./QuickView").then((m) => m.QuickView), { ssr: false });
const NEW_DAYS = 21;

function badge(p: P): string | null {
  if (p.stock <= 0) return "Sold out";
  if (p.stock <= 3) return `Last ${p.stock}`;
  if (p.compare_price && p.compare_price > p.price) return `−${Math.round(((p.compare_price - p.price) / p.compare_price) * 100)}%`;
  if (Date.now() - new Date(p.created_at).getTime() < NEW_DAYS * 86400_000) return "New in";
  return null;
}

/**
 * Editorial product card. Hover (mouse): second image crossfades in with a slow zoom and a quick-add bar
 * slides up with size chips for the chosen colour. Touch: a compact "+" opens quick view instead.
 */
export function ProductCard({ p, size = "md", priority = false }: { p: P; size?: "md" | "lg"; priority?: boolean }) {
  const { wishlist, toggleWish, add } = useCart();
  const liked = wishlist.includes(p.id);
  const [colour, setColour] = useState(0);
  const [qv, setQv] = useState(false);
  const media = useRef<HTMLDivElement>(null);
  const sale = p.compare_price && p.compare_price > p.price;
  const b = badge(p);
  const colourName = p.colours[colour] ?? "";
  const sizes = (p.variants || []).filter((v) => !colourName || v.colour === colourName);
  const img = colour < (p.images?.length ?? 0) ? colour : 0;
  const hasSecond = (p.images?.length ?? 0) > 1 && img === 0;
  const sizesAttr = size === "lg" ? "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 78vw" : "(min-width: 1024px) 23vw, (min-width: 768px) 30vw, 48vw";
  const addSize = (vid: number, label: string) => add(vid, 1, false, { from: media.current!.getBoundingClientRect(), src: p.images?.[img]?.src, label: `${p.name} (${label})` });

  return (
    <article className="group relative" data-cursor="View">
      <div ref={media} className="relative aspect-[3/4] overflow-hidden bg-linen">
        <Link href={`/products/${p.slug}`} className="absolute inset-0 block" aria-label={p.name} draggable={false}>
          <div className="absolute inset-0 transition-transform duration-[1400ms] ease-[var(--ease-out-soft)] [@media(hover:hover)]:group-hover:scale-[1.06]">
            <ProductImage images={p.images} index={img} hue={p.art_hue} kind={p.art_kind} name={p.name} sizes={sizesAttr} preload={priority} />
            {hasSecond && (
              <div className="absolute inset-0 opacity-0 transition-opacity duration-700 [@media(hover:hover)]:group-hover:opacity-100" aria-hidden="true">
                <ProductImage images={p.images} index={1} hue={p.art_hue} kind={p.art_kind} name="" sizes={sizesAttr} decorative />
              </div>
            )}
          </div>
        </Link>
        {b && <span className={`pointer-events-none absolute left-2.5 top-2.5 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${b === "New in" ? "bg-lime text-ink" : b.startsWith("−") ? "bg-ink text-lime" : b === "Sold out" ? "bg-white/90 text-muted" : "bg-ink text-white"}`}>{b}</span>}
        <button onClick={() => toggleWish(p.id)} aria-pressed={liked} aria-label={liked ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
          className={`absolute right-2 top-2 flex h-11 w-11 items-center justify-center text-ink transition [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 ${liked ? "!opacity-100" : ""}`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-paper/90"><Heart size={16} className={liked ? "heart-pop fill-[#e5484d] text-[#e5484d]" : ""} /></span>
        </button>

        {/* Hover quick-add with sizes (mouse) */}
        <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-paper/95 px-3 pb-3 pt-2.5 backdrop-blur-[2px] transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:translate-y-0 group-focus-within:translate-y-0 [@media(hover:hover)]:block">
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.18em] text-muted">{p.stock <= 0 ? "Sold out" : sizes.length > 1 ? "Quick add · choose size" : "Quick add"}</p>
            <button onClick={() => setQv(true)} className="text-[10px] uppercase tracking-[0.18em] underline-offset-4 hover:underline" aria-label={`Quick view ${p.name}`}>Quick view</button>
          </div>
          {p.stock > 0 && (
            <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label={`Sizes for ${p.name}${colourName ? `, ${colourName}` : ""}`}>
              {sizes.map((v) => (
                <button key={v.id} disabled={v.stock <= 0} onClick={() => addSize(v.id, v.label)} aria-label={v.stock <= 0 ? `${v.label}, sold out` : `Add ${p.name} size ${v.label} to bag`}
                  className={`flex h-9 min-w-9 flex-1 items-center justify-center border px-1.5 text-xs transition ${v.stock <= 0 ? "cursor-not-allowed border-line text-muted line-through" : "border-line hover:border-ink hover:bg-ink hover:text-paper"}`}>
                  {v.label === "One size" ? "Add to bag" : v.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {/* Touch: compact add -> quick view */}
        <button onClick={() => setQv(true)} aria-label={`Choose size for ${p.name}`} className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center [@media(hover:hover)]:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-paper/95 shadow-card"><Plus size={16} /></span>
        </button>
      </div>
      <div className="flex items-start justify-between gap-3 pt-3">
        <div className="min-w-0">
          <h3 className={`truncate font-display leading-snug ${size === "lg" ? "text-xl" : "text-lg"}`}><Link href={`/products/${p.slug}`} className="link-draw">{p.name}</Link></h3>
          <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-muted">{p.category_name}{p.colours.length > 1 ? ` · ${p.colours.length} colours` : colourName ? ` · ${colourName}` : ""}</p>
        </div>
        <p className="shrink-0 text-right text-sm tabular-nums">
          {sale && <span className="mr-1.5 text-xs text-muted line-through" aria-label={`was ${inr(p.compare_price!)}`}>{inr(p.compare_price!)}</span>}
          <span className={sale ? "text-accent-dark" : ""}>{inr(p.price)}</span>
        </p>
      </div>
      {p.colours.length > 1 && (
        <div className="mt-2 flex items-center gap-1" role="group" aria-label={`Colours for ${p.name}`}>
          {p.colours.slice(0, 5).map((c, i) => (
            <button key={c} type="button" title={c} aria-label={`Show ${c}`} aria-pressed={i === colour} onClick={() => setColour(i)} onMouseEnter={() => setColour(i)} onFocus={() => setColour(i)}
              className="flex h-7 w-7 items-center justify-center">
              <span className={`block h-3.5 w-3.5 rounded-full ring-offset-2 ring-offset-paper ${i === colour ? "ring-1 ring-ink" : "ring-1 ring-ink/15"}`} style={{ background: swatch(c) }} />
            </button>
          ))}
        </div>
      )}
      {qv && <QuickView slug={p.slug} onClose={() => setQv(false)} />}
    </article>
  );
}
