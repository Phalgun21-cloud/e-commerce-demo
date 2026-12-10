"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Minus, Plus, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { ProductImage } from "./ProductImage";
import { useDialog } from "./useDialog";
import { inr, swatch } from "./swatch";
import type { ProductImage as Img } from "@/server/images";

interface D { id: number; slug: string; name: string; description: string; price: number; compare_price: number | null; category_name: string; art_hue: number; art_kind: string; images: Img[]; variants: { id: number; label: string; colour: string; stock: number }[] }

export function QuickView({ slug, onClose }: { slug: string; onClose: () => void }) {
  const [d, setD] = useState<D | null>(null);
  const [err, setErr] = useState(false);
  const [vid, setVid] = useState(0);
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { add } = useCart();
  const close = useCallback(() => onClose(), [onClose]);
  useDialog(ref, true, close);

  useEffect(() => {
    let live = true;
    fetch(`/api/products/${encodeURIComponent(slug)}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((j: D) => {
      if (!live) return;
      setD(j); setVid((j.variants.find((v) => v.stock > 0) || j.variants[0])?.id ?? 0);
    }).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [slug]);

  const v = d?.variants.find((x) => x.id === vid);
  const out = !v || v.stock <= 0;
  const sale = d?.compare_price && d.compare_price > d.price;

  const pickVariant = (id: number) => {
    setVid(id); setQty(1);
    const i = d!.variants.findIndex((x) => x.id === id);
    if (i >= 0 && i < (d!.images?.length ?? 0)) setImg(i);
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <motion.div className="absolute inset-0 bg-night/50" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} />
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={d ? `Quick view: ${d.name}` : "Quick view"}
        className="relative grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-md bg-paper shadow-lift sm:grid-cols-2 sm:rounded-md"
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
        <button onClick={close} aria-label="Close quick view" className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-sm bg-paper/90 shadow-card hover:bg-ink hover:text-paper"><X size={18} /></button>
        <div ref={media} className="relative aspect-[4/5] bg-linen sm:aspect-auto sm:min-h-[460px]">
          {d ? <ProductImage images={d.images} index={img} hue={d.art_hue} kind={d.art_kind} name={d.name} sizes="(min-width: 640px) 448px, 100vw" /> : <div className="skeleton absolute inset-0" />}
          {d && d.images.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {d.images.map((_, i) => <button key={i} onClick={() => setImg(i)} aria-label={`Show image ${i + 1}`} aria-pressed={i === img} className="flex h-8 items-center px-0.5"><span className={`block h-1.5 rounded-full transition-all ${i === img ? "w-6 bg-ink" : "w-1.5 bg-ink/30"}`} /></button>)}
            </div>
          )}
        </div>
        <div className="flex flex-col p-6 sm:p-8">
          {err && <p role="alert" className="text-sm text-accent-dark">This product could not be loaded. <Link href={`/products/${slug}`} className="underline">Open the product page</Link>.</p>}
          {!d && !err && <div className="space-y-3"><div className="skeleton h-4 w-24" /><div className="skeleton h-9 w-3/4" /><div className="skeleton h-6 w-32" /><div className="skeleton h-24 w-full" /></div>}
          {d && (
            <>
              <p className="eyebrow text-muted">{d.category_name}</p>
              <h2 className="mt-2 text-3xl leading-tight sm:text-4xl" data-autofocus tabIndex={-1}>{d.name}</h2>
              <p className="mt-3 flex items-baseline gap-3 text-xl"><span className="font-medium">{inr(d.price)}</span>{sale && <><span className="text-base text-muted line-through">{inr(d.compare_price!)}</span><span className="text-sm font-medium text-accent-dark">Save {inr(d.compare_price! - d.price)}</span></>}</p>
              <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted">{d.description}</p>
              <fieldset className="mt-5">
                <legend className="label">Option</legend>
                <div className="flex flex-wrap gap-2">
                  {d.variants.map((x) => (
                    <label key={x.id} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xs border px-3 text-sm transition ${x.id === vid ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"} ${x.stock <= 0 ? "opacity-50" : ""}`}>
                      <input type="radio" name="qv-variant" className="sr-only" checked={x.id === vid} onChange={() => pickVariant(x.id)} />
                      {x.colour && x.colour !== "Assorted" && <span className="h-3 w-3 rounded-full ring-1 ring-current/20" style={{ background: swatch(x.colour) }} aria-hidden="true" />}
                      {x.label}{x.colour && x.colour !== "Assorted" ? ` · ${x.colour}` : ""}{x.stock <= 0 ? " (sold out)" : ""}
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="mt-3 text-sm" aria-live="polite">{out ? <span className="text-accent-dark">Out of stock</span> : v!.stock <= 5 ? <span className="text-accent-dark">Only {v!.stock} left</span> : <span className="text-teal-dark">In stock, ships in 1–2 days</span>}</p>
              <div className="mt-5 flex items-center gap-3">
                <div className="flex items-center rounded-xs border border-line">
                  <button aria-label="Decrease quantity" className="flex h-11 w-11 items-center justify-center" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus size={16} /></button>
                  <span className="w-8 text-center tabular-nums" aria-live="polite" aria-label={`Quantity ${qty}`}>{qty}</span>
                  <button aria-label="Increase quantity" className="flex h-11 w-11 items-center justify-center" onClick={() => setQty((q) => Math.min(Math.max(1, v?.stock || 1), q + 1))}><Plus size={16} /></button>
                </div>
                <button disabled={out} className="btn btn-dark flex-1" onClick={() => {
                  add(vid, qty, false, { from: media.current!.getBoundingClientRect(), src: d.images[img]?.src, label: d.name });
                  close();
                }}>Add to bag</button>
              </div>
              <Link href={`/products/${d.slug}`} onClick={close} className="link-draw mt-6 inline-flex items-center gap-1 self-start text-xs uppercase tracking-[0.14em]">View full details <ArrowRight size={14} /></Link>
            </>
          )}
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
