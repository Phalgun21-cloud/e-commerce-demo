"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "./ProductCard";

type P = Parameters<typeof ProductCard>[0]["p"];

/** Tabbed product grid (New in / Bestsellers / Under ₹1,999). */
export function ProductTabs({ tabs }: { tabs: { label: string; href: string; items: P[] }[] }) {
  const [t, setT] = useState(0);
  const cur = tabs[t];
  return (
    <div>
      <div role="tablist" aria-label="Product groups" className="no-scrollbar flex gap-2 overflow-x-auto px-4 sm:px-0">
        {tabs.map((x, k) => (
          <button key={x.label} role="tab" id={`tab-${k}`} aria-selected={k === t} aria-controls="tabpanel" onClick={() => setT(k)}
            className={`shrink-0 border px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${k === t ? "border-ink bg-ink text-lime" : "border-line bg-white hover:border-ink"}`}>{x.label}</button>
        ))}
      </div>
      <div id="tabpanel" role="tabpanel" aria-labelledby={`tab-${t}`} key={t} className="tab-fade mt-6 grid grid-cols-2 gap-x-3 gap-y-8 px-4 sm:gap-x-5 sm:px-0 md:grid-cols-3 lg:grid-cols-4">
        {cur.items.map((p, i) => <ProductCard key={p.id} p={p} priority={t === 0 && i < 2} />)}
      </div>
      <div className="mt-8 flex justify-center"><Link href={cur.href} className="btn btn-dark">View all {cur.label} <ArrowRight size={14} /></Link></div>
    </div>
  );
}
