"use client";
import Image from "next/image";
import { ProductArt } from "./ProductArt";
import { inr } from "./swatch";
import type { QuoteLine } from "@/server/orders";

/** Thumbnail for a cart/checkout line: real photo when available, generated art otherwise. */
export function LineThumb({ l, sizes = "96px" }: { l: QuoteLine; sizes?: string }) {
  return l.image
    ? <Image src={l.image.src} alt={l.image.alt || l.name} fill sizes={sizes} placeholder={l.image.blur ? "blur" : "empty"} blurDataURL={l.image.blur} className="object-cover" />
    : <ProductArt hue={l.artHue} kind={l.artKind} label={l.name} className="absolute inset-0 h-full w-full" />;
}

/** Free-shipping progress bar with a plain-text status (not colour alone). */
export function ShipProgress({ subtotal, freeAbove }: { subtotal: number; freeAbove: number }) {
  const left = Math.max(0, freeAbove - subtotal);
  const pct = Math.min(100, (subtotal / Math.max(1, freeAbove)) * 100);
  return (
    <div className="rounded-sm bg-linen px-3 py-3">
      <p className="text-sm" aria-live="polite">{left > 0 ? <>You are <strong className="font-medium">{inr(left)}</strong> away from free shipping.</> : <>You have unlocked <strong className="font-medium">free shipping</strong>.</>}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper" role="progressbar" aria-label="Progress to free shipping" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <div className="h-full rounded-full bg-teal transition-[width] duration-500 ease-[var(--ease-out-soft)]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Quantity number that slides when it changes. */
export function AnimatedQty({ n }: { n: number }) {
  return (
    <span className="relative inline-flex h-5 w-8 justify-center overflow-hidden text-sm tabular-nums" aria-live="polite">
      <span key={n} className="qty-in">{n}</span>
    </span>
  );
}
