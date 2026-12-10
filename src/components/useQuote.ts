"use client";
import { useEffect, useState } from "react";
import type { CartItem } from "./CartProvider";
import type { Quote } from "@/server/orders";

export function useQuote(items: CartItem[], coupon: string, method: "online" | "cod", delivery: "standard" | "express" = "standard") {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const key = JSON.stringify([items, coupon, method, delivery]);
  useEffect(() => {
    if (!items.length) { setQuote(null); return; }
    const ctrl = new AbortController();
    setLoading(true);
    fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items, coupon, method, delivery }), signal: ctrl.signal })
      .then((r) => r.json()).then((q: Quote) => { setQuote(q); setLoading(false); })
      .catch((e) => { if (e.name !== "AbortError") setLoading(false); });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { quote, loading };
}
