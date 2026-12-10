"use client";
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useReducedMotionSafe as useReducedMotion } from "./motion";

/**
 * One accessible carousel for the whole store.
 * - Native scroll-snap track (touch, trackpad and wheel work natively) enhanced with mouse drag + momentum.
 * - "focus": the centred slide is full size, neighbours are smaller, dimmed and offset (depth).
 *   "row": several slides per view with a gentle edge fade only.
 * - Slide depth is written to a CSS variable on each slide in rAF, so scrolling never re-renders React.
 * - Keyboard: Left/Right arrows when focus is inside. Autoplay pauses on hover/focus/hidden tab and is off for reduced motion.
 */
export function Carousel({
  children, label, variant = "row", slideClass = "w-[78cqw] sm:w-[46cqw] lg:w-[31cqw]", autoplay = 0, tone = "light", className = "", controlsPosition = "bottom", showProgress = true,
}: {
  children: ReactNode; label: string; variant?: "focus" | "row"; slideClass?: string; autoplay?: number; tone?: "light" | "dark";
  className?: string; controlsPosition?: "bottom" | "top"; showProgress?: boolean;
}) {
  const slides = Children.toArray(children);
  const n = slides.length;
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(autoplay > 0);
  const [hold, setHold] = useState(false); // hover / focus pause
  const drag = useRef<{ x: number; left: number; t: number; v: number; moved: boolean } | null>(null);

  useEffect(() => { if (reduce) setPlaying(false); }, [reduce]);

  const measure = useCallback(() => {
    const el = track.current; if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0, bestD = Infinity;
    const items = Array.from(el.children) as HTMLElement[];
    items.forEach((s, i) => {
      const c = s.offsetLeft + s.offsetWidth / 2;
      const raw = (c - mid) / s.offsetWidth; // -1..1 around the centre
      const d = Math.min(1, Math.abs(raw));
      s.style.setProperty("--d", d.toFixed(3));
      s.style.setProperty("--dir", raw < 0 ? "-1" : "1");
      if (Math.abs(c - mid) < bestD) { bestD = Math.abs(c - mid); best = i; }
    });
    const max = el.scrollWidth - el.clientWidth;
    // In "row" mode, the slide whose start is nearest the track's start edge is active (last one once fully scrolled).
    if (variant === "row") {
      const start = items[0]?.offsetLeft ?? 0;
      let bd = Infinity;
      items.forEach((s, i) => { const dd = Math.abs(s.offsetLeft - start - el.scrollLeft); if (dd < bd) { bd = dd; best = i; } });
      if (max > 0 && el.scrollLeft >= max - 2 && best < n - 1 && bd > 4) best = n - 1;
    }
    setActive(best);
    setProgress(max > 0 ? el.scrollLeft / max : 0);
  }, [n, variant]);

  useEffect(() => {
    const el = track.current; if (!el) return;
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    measure();
    el.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { el.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [measure]);

  const go = useCallback((i: number) => {
    const el = track.current; if (!el) return;
    const idx = (i + n) % n;
    const s = el.children[idx] as HTMLElement | undefined; if (!s) return;
    const left = variant === "focus" ? s.offsetLeft - (el.clientWidth - s.offsetWidth) / 2 : s.offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    el.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [n, reduce, variant]);

  useEffect(() => {
    if (!playing || hold || reduce || n < 2) return;
    const id = setInterval(() => { if (document.visibilityState === "visible") go(active + 1); }, autoplay);
    return () => clearInterval(id);
  }, [playing, hold, reduce, autoplay, active, go, n]);

  // Mouse drag with momentum (touch and trackpads use native scrolling).
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = track.current!; el.style.scrollSnapType = "none"; el.style.scrollBehavior = "auto";
    drag.current = { x: e.clientX, left: el.scrollLeft, t: performance.now(), v: 0, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const el = track.current!;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) { d.moved = true; el.setPointerCapture?.(e.pointerId); }
    const now = performance.now();
    const next = d.left - dx;
    d.v = (el.scrollLeft - next) / Math.max(1, now - d.t); d.t = now;
    el.scrollLeft = next;
  };
  const endDrag = () => {
    const d = drag.current; if (!d) return;
    const el = track.current!;
    drag.current = null;
    const target = el.scrollLeft - d.v * 180; // momentum fling
    el.style.scrollSnapType = ""; el.style.scrollBehavior = "";
    // Snap to the slide nearest the projected position.
    const items = Array.from(el.children) as HTMLElement[];
    const mid = target + el.clientWidth / 2;
    let best = 0, bd = Infinity;
    items.forEach((s, i) => { const c = variant === "focus" ? s.offsetLeft + s.offsetWidth / 2 : s.offsetLeft; const dd = Math.abs((variant === "focus" ? mid : target + items[0].offsetLeft) - c); if (dd < bd) { bd = dd; best = i; } });
    go(best);
    if (d.moved) { const stop = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); }; el.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 50); }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1); }
  };

  const dark = tone === "dark";
  const btn = `pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border transition duration-300 ${dark ? "border-paper/40 bg-studio/60 text-paper hover:bg-paper hover:text-ink" : "border-line bg-paper/90 text-ink shadow-card hover:bg-ink hover:text-paper"}`;
  const pad = String(n).padStart(2, "0");

  const controls = (
    <div className={`flex items-center gap-4 ${controlsPosition === "top" ? "" : "mt-6"} px-4 sm:px-0`}>
      <p className={`eyebrow tabular-nums ${dark ? "text-paper/80" : "text-muted"}`} aria-hidden="true"><span className={dark ? "text-paper" : "text-ink"}>{String(active + 1).padStart(2, "0")}</span> / {pad}</p>
      {showProgress && <div className={`relative h-px flex-1 ${dark ? "bg-paper/20" : "bg-line"}`} aria-hidden="true"><span className={`absolute inset-y-0 left-0 ${dark ? "bg-paper" : "bg-ink"} transition-[width] duration-300`} style={{ width: `${Math.max(1 / n, progress) * 100}%`, height: 1 }} /></div>}
      <div className="flex items-center gap-1.5" role="group" aria-label="Choose slide">
        {slides.map((_, i) => (
          <button key={i} type="button" onClick={() => go(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === active ? "true" : undefined}
            className="group flex h-11 items-center justify-center px-0.5">
            <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === active ? `w-6 ${dark ? "bg-paper" : "bg-ink"}` : `w-1.5 ${dark ? "bg-paper/40 group-hover:bg-paper/70" : "bg-ink/25 group-hover:bg-ink/50"}`}`} />
          </button>
        ))}
      </div>
      {autoplay > 0 && !reduce && (
        <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause autoplay" : "Start autoplay"} className={`flex h-11 w-11 items-center justify-center ${dark ? "text-paper" : "text-ink"}`}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
      )}
    </div>
  );

  return (
    <section role="region" aria-roledescription="carousel" aria-label={label} className={`group/car relative ${className}`}
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocusCapture={() => setHold(true)} onBlurCapture={() => setHold(false)} onKeyDown={onKey}>
      {controlsPosition === "top" && <div className="mb-6">{controls}</div>}
      {/* Container-query units: slide widths are relative to the visible carousel, not the padded track. */}
      <div className="relative @container">
        <div ref={track} aria-live={playing && !hold ? "off" : "polite"} data-variant={variant} tabIndex={0}
          className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth ${variant === "focus" ? "gap-3 px-[11cqw] sm:gap-6 sm:px-[27cqw]" : "gap-4 px-4 sm:gap-6 sm:px-0 scroll-px-4 sm:scroll-px-0"} cursor-grab active:cursor-grabbing select-none outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper`}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} onPointerLeave={endDrag}
          onDragStart={(e) => e.preventDefault()}>
          {slides.map((s, i) => (
            <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`} data-active={i === active || undefined}
              className={`${slideClass} shrink-0 ${variant === "focus" ? "snap-center car-focus" : "snap-start"}`}>
              {s}
            </div>
          ))}
        </div>
        {n > 1 && (
          <div className="pointer-events-none absolute inset-y-0 left-0 right-0 hidden items-center justify-between px-2 sm:flex sm:px-4 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/car:opacity-100 [@media(hover:hover)]:group-focus-within/car:opacity-100 transition-opacity duration-300">
            <button type="button" className={btn} onClick={() => go(active - 1)} aria-label="Previous slide"><ArrowLeft size={18} /></button>
            <button type="button" className={btn} onClick={() => go(active + 1)} aria-label="Next slide"><ArrowRight size={18} /></button>
          </div>
        )}
      </div>
      {controlsPosition === "bottom" && n > 1 && controls}
    </section>
  );
}
