"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Minus, Plus, X, ShoppingBag, Plus as Add } from "lucide-react";
import { useCart } from "./CartProvider";
import { useQuote } from "./useQuote";
import { useDialog } from "./useDialog";
import { LineThumb, ShipProgress, AnimatedQty } from "./CartBits";
import { ProductImage } from "./ProductImage";
import { inr } from "./swatch";
import type { ProductCard as P } from "@/server/catalog";

/** "You might also like": in-stock single-variant best sellers not already in the bag (quick add). */
function Upsell({ exclude }: { exclude: number[] }) {
  const [list, setList] = useState<P[]>([]);
  const { add } = useCart();
  useEffect(() => { fetch("/api/products?sort=best&stock=1").then((r) => r.json()).then((r) => setList(r.products || [])).catch(() => {}); }, []);
  const items = list.filter((p) => p.variantCount === 1 && p.firstVariant && !exclude.includes(p.id)).slice(0, 6);
  if (!items.length) return null;
  return (
    <section className="mt-6" aria-label="You might also like">
      <h3 className="eyebrow text-muted">You might also like</h3>
      <div className="no-scrollbar -mx-5 mt-3 flex snap-x gap-3 overflow-x-auto px-5 pb-2">
        {items.map((p) => (
          <div key={p.id} className="w-36 shrink-0 snap-start">
            <Link href={`/products/${p.slug}`} className="relative block aspect-[4/5] overflow-hidden rounded-sm bg-linen"><ProductImage images={p.images} hue={p.art_hue} kind={p.art_kind} name={p.name} sizes="144px" /></Link>
            <p className="mt-2 line-clamp-1 text-sm">{p.name}</p>
            <div className="mt-1 flex items-center justify-between"><span className="text-xs text-muted">{inr(p.price)}</span>
              <button onClick={() => add(p.firstVariant!, 1, false)} aria-label={`Add ${p.name} to your bag`} className="flex h-9 w-9 items-center justify-center rounded-sm border border-line hover:bg-ink hover:text-paper"><Add size={14} /></button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CartDrawer() {
  const { open, setOpen, items, setQty, remove } = useCart();
  const { quote } = useQuote(open ? items : [], "", "online");
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  useDialog(ref, open, () => setOpen(false));

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-night/40" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside ref={ref} role="dialog" aria-modal="true" aria-label="Shopping bag"
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-paper shadow-lift"
            initial={reduce ? { opacity: 0 } : { x: "100%" }} animate={reduce ? { opacity: 1 } : { x: 0 }} exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="flex items-baseline gap-2 text-2xl">Your bag <span className="font-sans text-sm text-muted">{items.reduce((a, i) => a + i.qty, 0)} items</span></h2>
              <button data-autofocus onClick={() => setOpen(false)} aria-label="Close bag" className="flex h-11 w-11 items-center justify-center rounded-sm hover:bg-linen"><X size={20} /></button>
            </div>
            {!items.length ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-linen text-muted"><ShoppingBag size={26} /></span>
                <p className="font-display text-2xl">Your bag is empty</p>
                <p className="text-sm text-muted">Find something to make with.</p>
                <Link href="/collections" onClick={() => setOpen(false)} className="btn btn-dark">Shop now</Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 pb-6">
                  <div className="mt-4">{quote ? <ShipProgress subtotal={quote.subtotal} freeAbove={quote.freeShippingAbove} /> : <div className="skeleton h-[62px] rounded-sm" />}</div>
                  <ul className="mt-2">
                    {!quote && items.map((i) => <li key={i.variantId} className="flex gap-4 py-4"><div className="skeleton h-24 w-20 rounded-sm" /><div className="flex-1 space-y-2"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-3 w-1/3" /></div></li>)}
                    <AnimatePresence initial={false}>
                      {quote?.lines.map((l) => (
                        <motion.li key={l.variantId} layout initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16, height: 0 }} transition={{ duration: 0.25 }}
                          className="flex gap-4 border-b border-line py-4 last:border-0">
                          <Link href={`/products/${l.slug}`} onClick={() => setOpen(false)} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-sm bg-linen shadow-card"><LineThumb l={l} sizes="80px" /></Link>
                          <div className="min-w-0 flex-1">
                            <div className="flex justify-between gap-2"><p className="font-display text-lg leading-tight">{l.name}</p><span className="shrink-0 text-sm font-medium">{inr(l.unitPrice * l.qty)}</span></div>
                            <p className="text-xs text-muted">{l.variantLabel}{l.colour ? ` · ${l.colour}` : ""}</p>
                            <div className="mt-3 flex items-center justify-between">
                              <div className="flex items-center rounded-xs border border-line">
                                <button aria-label="Decrease quantity" className="flex h-9 w-9 items-center justify-center" onClick={() => setQty(l.variantId, l.qty - 1)}><Minus size={14} /></button>
                                <AnimatedQty n={l.qty} />
                                <button aria-label="Increase quantity" disabled={l.qty >= l.stock} className="flex h-9 w-9 items-center justify-center disabled:opacity-40" onClick={() => setQty(l.variantId, l.qty + 1)}><Plus size={14} /></button>
                              </div>
                              <button onClick={() => remove(l.variantId)} className="min-h-9 text-xs text-muted underline hover:text-ink">Remove</button>
                            </div>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                  {quote?.issues.map((i) => <p key={i.variantId + i.message} className="mb-2 text-sm text-accent-dark">{i.message}</p>)}
                  <Upsell exclude={quote?.lines.map((l) => l.productId) ?? []} />
                </div>
                <div className="border-t border-line bg-paper px-5 py-4 shadow-[0_-12px_30px_-24px_rgb(38_35_31/.5)]">
                  <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-medium">{inr(quote?.subtotal ?? 0)}</span></div>
                  <p className="mt-1 text-xs text-muted">Shipping, GST and coupons are applied at checkout.</p>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-dark mt-3 w-full">Checkout</Link>
                  <Link href="/cart" onClick={() => setOpen(false)} className="btn btn-line mt-2 w-full">View bag</Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
