"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { ProductCard } from "@/components/ProductCard";
import type { ProductCard as P } from "@/server/catalog";

export default function Wishlist() {
  const { wishlist, ready, add, toggleWish } = useCart();
  const [size, setSize] = useState<Record<number, number>>({});
  const [items, setItems] = useState<P[] | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (!wishlist.length) { setItems([]); return; }
    fetch(`/api/products?ids=${wishlist.join(",")}`).then((r) => r.json()).then(setItems);
  }, [wishlist, ready]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="t-section">Wishlist</h1>
      {items === null ? <p className="mt-6 text-muted">Loading…</p> : !items.length ? (
        <div className="py-16 text-center"><p className="font-display text-3xl">Nothing saved yet</p><Link href="/collections" className="btn btn-dark mt-6">Browse products</Link></div>
      ) : <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">{items.map((p) => {
        const inStock = p.variants.filter((v) => v.stock > 0);
        const chosen = size[p.id] ?? inStock[0]?.id;
        return (
          <div key={p.id}>
            <ProductCard p={p} />
            {inStock.length > 0 ? (
              <div className="mt-3 flex gap-2">
                {inStock.length > 1 && <select aria-label={`Size for ${p.name}`} value={chosen} onChange={(e) => setSize((s) => ({ ...s, [p.id]: Number(e.target.value) }))} className="field !min-h-10 !w-auto !py-1 text-sm">{inStock.map((v) => <option key={v.id} value={v.id}>{v.label}{v.colour && p.colours.length > 1 ? ` · ${v.colour}` : ""}</option>)}</select>}
                <button onClick={() => { add(chosen!, 1, true); toggleWish(p.id); }} className="btn btn-dark flex-1 !py-2">Move to bag</button>
              </div>
            ) : <p className="mt-3 text-xs text-muted">Currently sold out</p>}
          </div>
        );
      })}</div>}
      <p className="mt-10 text-xs text-muted">Your wishlist is saved on this device.</p>
    </div>
  );
}
