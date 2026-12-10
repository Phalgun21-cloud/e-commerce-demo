"use client";
import Link from "next/link";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { useQuote } from "@/components/useQuote";
import { LineThumb, ShipProgress, AnimatedQty } from "@/components/CartBits";
import { Lock, ShoppingBag } from "lucide-react";
import { OrderSummary } from "@/components/OrderSummary";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function CartPage() {
  const { items, setQty, remove, ready, swap } = useCart();
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState("");
  const { quote } = useQuote(items, applied, "online");
  if (ready && !items.length) {
    return <div className="mx-auto max-w-xl px-4 py-24 text-center"><span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-linen text-muted"><ShoppingBag size={26} /></span><h1 className="text-4xl">Your bag is empty</h1><p className="mt-3 text-muted">Find something to make with.</p><Link href="/collections" className="btn btn-dark mt-6">Shop now</Link></div>;
  }
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="t-section">Your bag</h1>
      {quote && <div className="mt-6 max-w-xl"><ShipProgress subtotal={quote.subtotal} freeAbove={quote.freeShippingAbove} /></div>}
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-line border-y border-line">
          {!quote && items.map((i) => <li key={i.variantId} className="flex gap-4 py-5"><div className="skeleton h-28 w-24 rounded-sm" /><div className="flex-1 space-y-2"><div className="skeleton h-5 w-2/3" /><div className="skeleton h-3 w-1/3" /></div></li>)}
          {quote?.lines.map((l) => (
            <li key={l.variantId} className="flex gap-4 py-5">
              <Link href={`/products/${l.slug}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-sm bg-linen shadow-card"><LineThumb l={l} /></Link>
              <div className="flex-1">
                <Link href={`/products/${l.slug}`} className="font-display text-xl">{l.name}</Link>
                <p className="text-sm text-muted">{inr(l.unitPrice)}</p>
                {l.options.length > 1 ? (
                  <label className="mt-2 block text-xs text-muted">Size / colour
                    <select value={l.variantId} onChange={(e) => swap(l.variantId, Number(e.target.value))} className="field mt-1 !min-h-10 !w-auto !py-1.5 text-sm" aria-label={`Change size or colour for ${l.name}`}>
                      {l.options.map((o) => <option key={o.id} value={o.id} disabled={o.stock <= 0 && o.id !== l.variantId}>{o.label}{o.colour ? ` · ${o.colour}` : ""}{o.stock <= 0 ? " (sold out)" : ""}</option>)}
                    </select>
                  </label>
                ) : <p className="text-sm text-muted">{l.variantLabel}{l.colour ? ` · ${l.colour}` : ""}</p>}
                <div className="mt-3 flex items-center gap-4">
                  <div className="flex items-center rounded-xs border border-line">
                    <button aria-label="Decrease quantity" className="flex h-10 w-10 items-center justify-center" onClick={() => setQty(l.variantId, l.qty - 1)}><Minus size={14} /></button>
                    <AnimatedQty n={l.qty} />
                    <button aria-label="Increase quantity" disabled={l.qty >= l.stock} className="flex h-10 w-10 items-center justify-center disabled:opacity-40" onClick={() => setQty(l.variantId, l.qty + 1)}><Plus size={14} /></button>
                  </div>
                  <button className="text-sm text-muted underline" onClick={() => remove(l.variantId)}>Remove</button>
                </div>
              </div>
              <p className="text-sm font-medium">{inr(l.unitPrice * l.qty)}</p>
            </li>
          ))}
        </ul>
        <aside className="h-fit rounded-md bg-paper p-6 shadow-float ring-1 ring-line/70 lg:sticky lg:top-24">
          <h2 className="mb-4 text-2xl">Summary</h2>
          {quote && <OrderSummary quote={quote} method="online" />}
          <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(code); }}>
            <label htmlFor="promo" className="sr-only">Promo code</label>
            <input id="promo" className="field" placeholder="Promo code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn btn-line">Apply</button>
          </form>
          {quote?.couponError && <p role="alert" className="mt-2 text-sm text-accent-dark">{quote.couponError}</p>}
          {quote?.coupon && <p role="status" className="mt-2 text-sm">Coupon {quote.coupon.code} applied.</p>}
          {quote?.issues.map((i) => <p key={i.message} className="mt-2 text-sm text-accent-dark">{i.message}</p>)}
          <Link href={applied ? `/checkout?coupon=${encodeURIComponent(applied)}` : "/checkout"} className="btn btn-dark mt-5 w-full">Proceed to checkout</Link>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted"><Lock size={12} /> Secure checkout · UPI, cards, COD</p>
        </aside>
      </div>
    </div>
  );
}
