"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Truck, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { useQuote } from "./useQuote";
import { inr } from "./swatch";

/** Floating, dismissible free-shipping progress near the bag. Only shows with items in the bag. */
export function ShippingPill() {
  const { items, open, ready } = useCart();
  const [hidden, setHidden] = useState(true);
  const path = usePathname();
  useEffect(() => { try { setHidden(sessionStorage.getItem("ak_ship_pill") === "0"); } catch { setHidden(false); } }, []);
  const { quote } = useQuote(!hidden && !open && ready ? items : [], "", "online");
  if (hidden || open || !quote || !items.length || path === "/cart" || path === "/checkout") return null;
  const left = Math.max(0, quote.freeShippingAbove - quote.subtotal);
  const pct = Math.min(100, (quote.subtotal / Math.max(1, quote.freeShippingAbove)) * 100);
  return (
    <div className="fade-up fixed right-4 top-[7.5rem] z-30 hidden w-64 rounded-md bg-paper p-3 shadow-float ring-1 ring-line md:block" role="status">
      <div className="flex items-start gap-2 text-sm">
        <Truck size={16} className="mt-0.5 shrink-0 text-teal-dark" />
        <p className="flex-1 leading-snug">{left > 0 ? <>Add <strong className="font-medium">{inr(left)}</strong> for free shipping</> : <>You have <strong className="font-medium">free shipping</strong></>}</p>
        <button onClick={() => { setHidden(true); try { sessionStorage.setItem("ak_ship_pill", "0"); } catch { /* ignore */ } }} aria-label="Hide shipping progress" className="-mr-1 -mt-1 flex h-8 w-8 items-center justify-center text-muted hover:text-ink"><X size={14} /></button>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-linen" aria-hidden="true"><div className="h-full rounded-full bg-teal transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
