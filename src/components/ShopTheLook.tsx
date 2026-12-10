"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { SiteImage } from "./SiteImage";
import { useCart } from "./CartProvider";
import type { ProductCard as P } from "@/server/catalog";

export interface Look { id: string; title: string; img: string; alt: string; spots: { x: number; y: number; product: P }[] }
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Shop the look: an outfit photo with numbered hotspots, linked to a product list where each piece can be added in a chosen size. */
export function ShopTheLook({ looks }: { looks: Look[] }) {
  const [li, setLi] = useState(0);
  const [active, setActive] = useState(0);
  const look = looks[li];
  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
      <div className="relative aspect-[4/5] overflow-hidden bg-linen">
        <SiteImage key={look.img} src={look.img} alt={look.alt} sizes="(min-width: 1024px) 50vw, 100vw" className="tab-fade object-[50%_30%]" />
        {look.spots.map((s, k) => (
          <button key={s.product.id} onClick={() => setActive(k)} onMouseEnter={() => setActive(k)} style={{ left: `${s.x}%`, top: `${s.y}%` }}
            aria-label={`Show ${s.product.name}`} aria-pressed={active === k}
            className={`absolute z-[1] flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xs font-bold transition ${active === k ? "scale-110 bg-lime text-ink" : "bg-white/90 text-ink hover:bg-lime"}`}>
            <span className={`absolute inset-0 rounded-full ${active === k ? "" : "hotspot-pulse"}`} aria-hidden="true" />
            {k + 1}
          </button>
        ))}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {looks.map((l, k) => (
            <button key={l.id} onClick={() => { setLi(k); setActive(0); }} aria-pressed={k === li}
              className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] transition ${k === li ? "bg-ink text-lime" : "bg-white/85 text-ink hover:bg-white"}`}>{l.title}</button>
          ))}
        </div>
      </div>
      <div className="flex flex-col self-start lg:sticky lg:top-24">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted">{look.spots.length} pieces in this look</p>
        <ol className="divide-y divide-line border-y border-line">
          {look.spots.map((s, k) => <Row key={s.product.id} n={k + 1} p={s.product} on={active === k} onFocus={() => setActive(k)} />)}
        </ol>
        <p className="mt-4 text-sm text-muted">
          Total for the look: <strong className="text-ink">{inr(look.spots.reduce((a, s) => a + s.product.price, 0))}</strong>. Pick sizes and add each piece, or tap a product to see details.
        </p>
      </div>
    </div>
  );
}

function Row({ n, p, on, onFocus }: { n: number; p: P; on: boolean; onFocus: () => void }) {
  const { add } = useCart();
  const inStock = p.variants.filter((v) => v.stock > 0);
  const [vid, setVid] = useState<number | "">(inStock.length === 1 ? inStock[0].id : "");
  const [done, setDone] = useState(false);
  const img = useRef<HTMLDivElement>(null);
  const sale = p.compare_price && p.compare_price > p.price;
  const submit = () => {
    if (!vid) return;
    const v = p.variants.find((x) => x.id === vid)!;
    add(vid, 1, false, { from: img.current!.getBoundingClientRect(), src: p.images?.[0]?.src, label: `${p.name} (${v.label})` });
    setDone(true); setTimeout(() => setDone(false), 1600);
  };
  return (
    <li onMouseEnter={onFocus} onFocus={onFocus} className={`flex gap-4 py-4 transition ${on ? "bg-white/70" : ""}`}>
      <span className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${on ? "bg-lime text-ink" : "bg-ink text-white"}`}>{n}</span>
      <div ref={img} className="relative h-28 w-22 shrink-0 overflow-hidden bg-linen sm:w-24">
        {p.images?.[0] && <SiteImage src={p.images[0].src} alt="" sizes="96px" />}
      </div>
      <div className="min-w-0 flex-1">
        <Link href={`/products/${p.slug}`} className="link-draw font-semibold">{p.name}</Link>
        <p className="text-xs uppercase tracking-[0.12em] text-muted">{p.category_name}</p>
        <p className="mt-1 text-sm"><span className="font-semibold">{inr(p.price)}</span>{sale && <s className="ml-2 text-muted">{inr(p.compare_price!)}</s>}</p>
        {inStock.length === 0 ? <p className="mt-2 text-xs font-semibold uppercase text-muted">Sold out</p> : (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor={`stl-${p.id}`}>Size for {p.name}</label>
            <select id={`stl-${p.id}`} value={vid} onChange={(e) => setVid(e.target.value ? Number(e.target.value) : "")} className="field !min-h-9 !w-auto !py-1.5 text-sm">
              <option value="">Size</option>
              {p.variants.map((v) => <option key={v.id} value={v.id} disabled={v.stock <= 0}>{v.label}{v.stock <= 0 ? " (sold out)" : ""}</option>)}
            </select>
            <button onClick={submit} disabled={!vid} className="btn btn-dark !min-h-9 !px-3 !py-1.5 disabled:cursor-not-allowed disabled:opacity-40">
              {done ? <><Check size={14} /> Added</> : <><Plus size={14} /> Add</>}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
