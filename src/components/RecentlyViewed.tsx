"use client";
import { useEffect, useState } from "react";
import { ProductCard } from "./ProductCard";
import { Carousel } from "./Carousel";
import type { ProductCard as P } from "@/server/catalog";

export function RecentlyViewed({ exclude, className }: { exclude: number; className?: string }) {
  const [items, setItems] = useState<P[]>([]);
  useEffect(() => {
    let ids: number[] = [];
    try { ids = (JSON.parse(localStorage.getItem("ak_recent") || "[]") as number[]).filter((i) => i !== exclude).slice(0, 8); } catch { /* ignore */ }
    if (!ids.length) return;
    fetch(`/api/products?ids=${ids.join(",")}`).then((r) => r.json()).then((rows: P[]) => setItems(ids.map((i) => rows.find((r) => r.id === i)).filter(Boolean) as P[]));
  }, [exclude]);
  if (!items.length) return null;
  return (
    <section className={className ?? "-mx-4 mt-20 sm:mx-0"}>
      <div className="mb-6 px-4 sm:px-0"><h2 className="t-display text-[clamp(2rem,4.6vw,3.6rem)] italic">Pick up where you left off.</h2></div>
      <Carousel label="Recently viewed" slideClass="w-[46cqw] sm:w-[30cqw] lg:w-[calc((100cqw-6rem)/5)]" showProgress={false}>
        {items.map((p) => <ProductCard key={p.id} p={p} />)}
      </Carousel>
    </section>
  );
}
