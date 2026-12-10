"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Expand } from "lucide-react";
import { ProductImage } from "./ProductImage";
import { useFinePointer } from "./motion";
import type { ProductImage as Img } from "@/server/images";

const Lightbox = dynamic(() => import("./Lightbox").then((m) => m.Lightbox), { ssr: false });

/**
 * Product gallery: swipeable main image (scroll-snap), hover lens zoom on desktop, thumbnail rail,
 * lightbox with keyboard navigation and pinch zoom. Listens for "ak:variant-image" to follow colour choice.
 */
export function Gallery({ images, hue, kind, name }: { images: Img[]; hue: number; kind: string; name: string }) {
  const count = Math.max(images.length, images.length ? 0 : 3); // fallback art has 3 generated views
  const [i, setI] = useState(0);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const [box, setBox] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();

  const go = (n: number, smooth = true) => {
    const idx = (n + count) % count;
    setI(idx);
    const el = track.current;
    el?.scrollTo({ left: idx * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };
  useEffect(() => {
    const on = (e: Event) => { const n = (e as CustomEvent<number>).detail; if (n >= 0 && n < count) go(n); };
    window.addEventListener("ak:variant-image", on);
    return () => window.removeEventListener("ak:variant-image", on);
  });

  return (
    <div className="md:flex md:flex-row-reverse md:items-start md:gap-4 md:self-start">
      <div className="relative min-w-0 flex-1">
        <div id="product-media" ref={track} onScroll={(e) => { const el = e.currentTarget; const n = Math.round(el.scrollLeft / el.clientWidth); if (n !== i) setI(n); }}
          className="no-scrollbar relative flex aspect-[3/4] snap-x snap-mandatory overflow-x-auto overflow-y-hidden bg-linen"
          aria-roledescription="carousel" aria-label={`${name} images`} role="region" tabIndex={0}
          onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); } if (e.key === "Enter") setBox(i); }}>
          {Array.from({ length: count }).map((_, n) => (
            <div key={n} role="group" aria-roledescription="slide" aria-label={`${n + 1} of ${count}`}
              className={`relative h-full w-full shrink-0 snap-center overflow-hidden ${fine ? "cursor-zoom-in" : "cursor-pointer"}`}
              onMouseMove={(e) => { if (!fine) return; const r = e.currentTarget.getBoundingClientRect(); setLens({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
              onMouseLeave={() => setLens(null)}
              onClick={() => setBox(n)}>
              <div className="absolute inset-0 transition-transform duration-200 ease-out" style={lens && n === i ? { transform: "scale(2)", transformOrigin: `${lens.x}% ${lens.y}%` } : undefined}>
                <ProductImage images={images} index={n} view={n} hue={hue} kind={kind} name={`${name}, image ${n + 1}`} sizes="(min-width: 1024px) 46vw, (min-width: 768px) 50vw, 100vw" preload={n === 0} />
              </div>
            </div>
          ))}
        </div>
        <button onClick={() => setBox(i)} className="absolute bottom-3 right-3 flex h-11 items-center gap-2 rounded-sm bg-paper/90 px-3 text-xs uppercase tracking-wider shadow-card hover:bg-ink hover:text-paper" aria-label="Enlarge: open full-screen gallery">
          <Expand size={15} /> <span className="hidden sm:inline">Enlarge</span>
        </button>
        {count > 1 && (
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 md:hidden" aria-hidden="true">
            {Array.from({ length: count }).map((_, n) => <span key={n} className={`block h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-ink" : "w-1.5 bg-ink/30"}`} />)}
          </div>
        )}
      </div>
      {count > 1 && (
        <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto md:mt-0 md:w-20 md:flex-col" role="group" aria-label="Choose image">
          {Array.from({ length: count }).map((_, n) => (
            <button key={n} onClick={() => go(n)} aria-label={`Show image ${n + 1}`} aria-pressed={i === n}
              className={`relative aspect-[3/4] w-16 shrink-0 overflow-hidden bg-linen ring-offset-2 ring-offset-paper transition md:w-full ${i === n ? "ring-1 ring-ink" : "opacity-70 hover:opacity-100"}`}>
              <ProductImage images={images} index={n} view={n} hue={hue} kind={kind} name="" sizes="80px" decorative />
            </button>
          ))}
        </div>
      )}
      {box !== null && <Lightbox images={images} count={count} start={box} hue={hue} kind={kind} name={name} onClose={(n) => { setBox(null); go(n, false); }} />}
    </div>
  );
}
