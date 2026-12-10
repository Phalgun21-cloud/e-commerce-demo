"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { inr } from "./swatch";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Writes scroll progress (0..1) of `ref` through its scroll range into the CSS variable --p on the element.
 * No React state, so scrolling never re-renders. `mode`: "through" = element top hits viewport top until its
 * bottom hits viewport bottom (for sticky sections); "view" = enters bottom until leaves top.
 */
function useScrollVar(ref: React.RefObject<HTMLElement | null>, mode: "through" | "view" = "through") {
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (reduced()) { el.style.setProperty("--p", mode === "view" ? "1" : "0"); return; }
    let raf = 0;
    const tick = () => {
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      const p = mode === "through" ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (vh + r.height);
      el.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(4));
    };
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); };
    tick(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [ref, mode]);
}

/**
 * Hero: full-bleed campaign image pinned for one extra screen. As you scroll, the photo eases from full-bleed
 * into an inset frame, the giant wordmark rises and fades, and the copy slides in.
 */
export function HeroScroll({ src, blur, alt, children, wordmark }: { src: string; blur?: string; alt: string; children: ReactNode; wordmark: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollVar(ref);
  return (
    <section ref={ref} className="hero-scroll relative -mt-[74px] h-[175svh]" aria-label="Autumn Winter 2026 campaign">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-studio">
        <div className="hero-frame absolute inset-0">
          <Image src={src} alt={alt} fill preload sizes="100vw" quality={75} placeholder={blur ? "blur" : "empty"} blurDataURL={blur} className="hero-img object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-studio/45 via-studio/5 to-studio/70" />
        </div>
        <p aria-hidden="true" className="hero-word t-display pointer-events-none absolute inset-x-0 bottom-[6vh] select-none whitespace-nowrap text-center text-[19vw] uppercase text-paper/95">{wordmark}</p>
        <div className="hero-copy absolute inset-x-0 bottom-0 top-0 mx-auto flex max-w-[1360px] flex-col justify-end px-5 pb-[30vh] text-paper sm:px-8 md:pb-[34vh]">{children}</div>
        <div aria-hidden="true" className="hero-cue absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-paper/80">
          Scroll<span className="block h-10 w-px origin-top animate-[cue_2.2s_ease-in-out_infinite] bg-paper/70" />
        </div>
      </div>
    </section>
  );
}

/** Pins the section and turns vertical scroll into horizontal travel of the track (desktop). Native swipe on small screens. */
export function HorizontalScroll({ children, title, intro }: { children: ReactNode; title: ReactNode; intro?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const measure = () => {
      if (!track.current || window.innerWidth < 1024 || reduced()) { setH(null); return; }
      const extra = track.current.scrollWidth - window.innerWidth;
      setH(Math.max(0, extra) + window.innerHeight);
      ref.current?.style.setProperty("--travel", `${Math.max(0, extra)}px`);
    };
    measure(); window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  useScrollVar(ref);
  return (
    <section ref={ref} className="hscroll relative" style={h ? { height: h } : undefined}>
      <div className={h ? "sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden" : "py-4"}>
        <div className="mx-auto mb-8 flex w-full max-w-[1360px] flex-wrap items-end justify-between gap-4 px-5 sm:px-8">{title}{intro}</div>
        <div ref={track} className={`hscroll-track flex gap-5 px-5 sm:gap-8 sm:px-8 ${h ? "w-max" : "no-scrollbar snap-x snap-mandatory scroll-px-5 overflow-x-auto sm:scroll-px-8"}`}>{children}</div>
        {h && <div aria-hidden="true" className="mx-auto mt-8 h-px w-full max-w-[1360px] px-8"><div className="h-px bg-line"><div className="hscroll-bar h-px origin-left bg-ink" /></div></div>}
      </div>
    </section>
  );
}

/** Each word brightens as the paragraph scrolls through the viewport. Readable as plain text without JS or motion. */
export function WordReveal({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useScrollVar(ref, "view");
  const words = text.split(" ");
  return (
    <p ref={ref} className={`word-reveal ${className}`}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => <span key={i} aria-hidden="true" style={{ ["--i" as string]: (i / words.length).toFixed(3) }}>{w} </span>)}
    </p>
  );
}

/** Image that drifts at its own speed (transform only) for layered collages. */
export function Drift({ children, speed = 60, className = "" }: { children: ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollVar(ref, "view");
  return <div ref={ref} className={`drift ${className}`} style={{ ["--s" as string]: `${speed}px` }}>{children}</div>;
}

export interface LookItem { x: number; y: number; slug: string; name: string; price: number; variantId: number | null; image?: string; label: string }
/** Shop the look: pulsing hotspots on a campaign image; each opens a mini product card with add-to-bag. */
export function ShopTheLook({ src, blur, alt, items }: { src: string; blur?: string; alt: string; items: LookItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const { add } = useCart();
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className="relative aspect-[4/5] overflow-hidden bg-linen" data-cursor="Explore">
      <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 45vw, 100vw" placeholder={blur ? "blur" : "empty"} blurDataURL={blur} className="object-cover" />
      {items.map((it, i) => (
        <div key={it.slug} className="absolute" style={{ left: `${it.x}%`, top: `${it.y}%` }}>
          <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} aria-label={`${it.name}, ${inr(it.price)}`}
            className="hotspot relative -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink shadow-lift transition hover:scale-110">
            {open === i ? <X size={15} /> : <Plus size={15} />}
          </button>
          {open === i && (
            <div className="fade-up absolute left-1/2 top-8 z-10 w-60 -translate-x-1/2 bg-paper p-3 text-ink shadow-lift" role="dialog" aria-label={it.name}>
              <div className="flex gap-3">
                {it.image && <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-linen"><Image src={it.image} alt="" fill sizes="64px" className="object-cover" /></div>}
                <div className="min-w-0">
                  <p className="font-display text-lg leading-tight">{it.name}</p>
                  <p className="mt-1 text-xs text-muted">{inr(it.price)}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href={`/products/${it.slug}`} className="btn btn-line !px-2 !py-2 !text-[10px]">View</Link>
                {it.variantId ? <button onClick={() => add(it.variantId!, 1, false, { from: ref.current!.getBoundingClientRect(), src: it.image, label: `${it.name} (${it.label})` })} className="btn btn-dark !px-2 !py-2 !text-[10px]">Add {it.label}</button>
                  : <Link href={`/products/${it.slug}`} className="btn btn-dark !px-2 !py-2 !text-[10px]">Choose</Link>}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** Desktop custom cursor: a small ring that follows the pointer and grows with a label over [data-cursor] elements. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || reduced()) return;
    const el = ref.current!; el.style.display = "flex";
    let x = -100, y = -100, cx = -100, cy = -100, raf = 0;
    const loop = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; raf = requestAnimationFrame(loop); };
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      const t = (e.target as HTMLElement).closest?.("[data-cursor]") as HTMLElement | null;
      const l = t?.dataset.cursor || "";
      setLabel((cur) => (cur === l ? cur : l));
    };
    const hide = () => { x = y = -100; };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", move, { passive: true }); document.addEventListener("pointerleave", hide);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", hide); };
  }, []);
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[90] hidden items-center justify-center" style={{ transform: "translate3d(-100px,-100px,0)" }}>
      <span className={`flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[10px] uppercase tracking-[0.2em] transition-[width,height,background-color,color] duration-300 ease-[var(--ease-out-soft)] ${label ? "h-20 w-20 bg-ink/85 text-paper backdrop-blur-[2px]" : "h-3 w-3 bg-ink/70 mix-blend-difference"}`}>{label}</span>
    </div>
  );
}

/** Animated line + arrow CTA used across the editorial sections. */
export function LineCta({ href, children, light = false }: { href: string; children: ReactNode; light?: boolean }) {
  return (
    <Link href={href} className={`group inline-flex items-center gap-4 text-[11px] uppercase tracking-[0.24em] ${light ? "text-paper" : "text-ink"}`}>
      <span className={`h-px w-10 origin-left transition-all duration-500 ease-[var(--ease-out-soft)] group-hover:w-16 ${light ? "bg-paper" : "bg-ink"}`} />
      {children}
      <ArrowRight size={14} className="transition-transform duration-500 group-hover:translate-x-1" />
    </Link>
  );
}
