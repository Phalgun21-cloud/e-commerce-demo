"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { SiteImage } from "./SiteImage";

export interface Slide {
  img: string; mobile?: string; alt: string; kicker: string; title: string; outline?: string; text: string; cta: [string, string]; pos?: string;
  product?: { name: string; slug: string; price: number; image: string };
}
const DUR = 6000;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Cinematic hero: crossfade + Ken Burns, pointer parallax, split headline reveal, thumbnail rail with progress, shoppable product chip. */
export function HeroSlider({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [reduce, setReduce] = useState(false);
  const root = useRef<HTMLElement>(null);
  const x0 = useRef<number | null>(null);
  const n = slides.length;
  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);
  const paused = hover || stopped || reduce;

  useEffect(() => { setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => { if (paused) return; const t = setTimeout(() => go(1), DUR); return () => clearTimeout(t); }, [i, paused, go]);

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !root.current) return;
    const r = root.current.getBoundingClientRect();
    root.current.style.setProperty("--mx", String((e.clientX - r.left) / r.width - 0.5));
    root.current.style.setProperty("--my", String((e.clientY - r.top) / r.height - 0.5));
  };
  const s = slides[i];
  const Title = i === 0 ? "h1" : "h2";

  return (
    <section ref={root} aria-roledescription="carousel" aria-label="Featured drops"
      className="hero-adv on-dark relative -mt-[74px] h-[92svh] min-h-[560px] max-h-[900px] overflow-hidden bg-ink text-white"
      onPointerMove={onMove} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onTouchStart={(e) => { x0.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (x0.current == null) return; const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); x0.current = null; }}>
      {/* Images */}
      {slides.map((sl, k) => (
        <div key={sl.img} aria-hidden="true" className={`absolute inset-0 transition-[opacity,clip-path] duration-[1100ms] ease-[cubic-bezier(.7,0,.2,1)] ${k === i ? "z-[1] opacity-100 [clip-path:inset(0_0_0_0)]" : "z-0 opacity-0 [clip-path:inset(0_0_0_100%)]"}`}>
          <div className="hero-par absolute -inset-[4%]">
            <div className={`absolute inset-0 ${k === i ? "slide-zoom" : ""}`}>
              <SiteImage src={sl.img} alt="" sizes="100vw" preload={k === 0} className={`${sl.mobile ? "hidden sm:block" : ""} ${sl.pos ?? "object-[50%_25%]"}`} />
              {sl.mobile && <SiteImage src={sl.mobile} alt="" sizes="100vw" preload={k === 0} className="object-[50%_20%] sm:hidden" />}
            </div>
          </div>
        </div>
      ))}
      <div className="absolute inset-0 z-[2] bg-[radial-gradient(ellipse_at_30%_80%,rgb(0_0_0/.75),transparent_65%),linear-gradient(to_top,rgb(0_0_0/.7),transparent_45%,rgb(0_0_0/.35))]" />

      {/* Giant counter */}
      <div aria-hidden="true" className="hero-par-slow pointer-events-none absolute right-[-2vw] top-[12%] z-[2] hidden select-none font-display text-[22vw] font-extrabold italic leading-none text-white/[0.06] lg:block">0{i + 1}</div>

      {/* Copy */}
      <div className="relative z-[3] mx-auto flex h-full max-w-[1360px] flex-col justify-end px-4 pb-24 sm:px-8 sm:pb-28 lg:pb-40">
        <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}: ${s.alt}`}>
          <p className="split-line flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-lime"><span className="h-px w-8 bg-lime" />{s.kicker}</p>
          <Title className="t-display mt-3 max-w-4xl text-[clamp(2.8rem,7.6vw,7rem)] italic">
            <span className="split-line block overflow-hidden"><span className="block">{s.title}</span></span>
            {s.outline && " "}
            {s.outline && <span className="split-line block overflow-hidden" style={{ animationDelay: ".12s" }}><span className="t-outline block">{s.outline}</span></span>}
          </Title>
          <div className="split-line mt-5 flex flex-wrap items-center gap-x-6 gap-y-4" style={{ animationDelay: ".24s" }}>
            <p className="max-w-sm text-white/85">{s.text}</p>
            <Link href={s.cta[1]} className="btn btn-lime group/c">{s.cta[0]} <ArrowUpRight size={15} className="transition group-hover/c:rotate-45" /></Link>
          </div>
        </div>
      </div>

      {/* Shoppable product chip */}
      {s.product && (
        <Link key={`p${i}`} href={`/products/${s.product.slug}`} className="chip-in group absolute right-4 top-24 z-[3] hidden w-60 items-center gap-3 border border-white/15 bg-black/45 p-2 pr-3 backdrop-blur-md transition hover:border-lime sm:right-8 md:flex">
          <span className="relative h-16 w-12 shrink-0 overflow-hidden bg-white/10"><SiteImage src={s.product.image} alt="" sizes="48px" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-lime">In this look</span>
            <span className="block truncate text-sm font-medium">{s.product.name}</span>
            <span className="block text-xs text-white/70">{inr(s.product.price)}</span>
          </span>
          <ArrowUpRight size={16} className="shrink-0 transition group-hover:rotate-45 group-hover:text-lime" />
        </Link>
      )}

      {/* Thumbnail rail */}
      <div className="absolute inset-x-0 bottom-0 z-[3]">
        <div className="mx-auto flex max-w-[1360px] items-end justify-between gap-4 px-4 pb-5 sm:px-8">
          <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
            <span className="text-lime">0{i + 1}</span><span className="h-px w-10 bg-white/30" /><span className="text-white/60">0{n}</span>
            <button onClick={() => setStopped((v) => !v)} aria-label={stopped ? "Play slideshow" : "Pause slideshow"} className="ml-2 flex h-8 w-8 items-center justify-center border border-white/30 hover:border-lime hover:text-lime">{stopped ? <Play size={12} /> : <Pause size={12} />}</button>
            <button onClick={() => go(-1)} aria-label="Previous slide" className="flex h-8 w-8 items-center justify-center border border-white/30 hover:border-lime hover:text-lime"><ChevronLeft size={14} /></button>
            <button onClick={() => go(1)} aria-label="Next slide" className="flex h-8 w-8 items-center justify-center border border-white/30 hover:border-lime hover:text-lime"><ChevronRight size={14} /></button>
          </div>
          <div className="hidden gap-2 lg:flex">
            {slides.map((sl, k) => (
              <button key={sl.img} onClick={() => setI(k)} aria-label={`Go to slide ${k + 1}: ${sl.kicker}`} aria-current={k === i}
                className={`group/t relative w-36 overflow-hidden border text-left transition ${k === i ? "border-lime" : "border-white/20 opacity-70 hover:opacity-100"}`}>
                <span className="relative block h-16 overflow-hidden"><SiteImage src={sl.img} alt="" sizes="144px" className={`${sl.pos ?? "object-[50%_25%]"} transition-transform duration-700 group-hover/t:scale-110`} /></span>
                <span className="block bg-black/60 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]">{sl.kicker}</span>
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white/15">{k === i && <span key={`${i}-${paused}`} className={`absolute inset-y-0 left-0 bg-lime ${paused ? "w-full" : "slide-progress"}`} style={{ animationDuration: `${DUR}ms` }} />}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 lg:hidden">
            {slides.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`Go to slide ${k + 1}`} aria-current={k === i} className={`h-1 transition-all ${k === i ? "w-8 bg-lime" : "w-4 bg-white/40"}`} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
