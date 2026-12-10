"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
/** prefers-reduced-motion, live. (No animation library needed for this.) */
export function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setR(m.matches);
    set(); m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  return r;
}

/** True only for a fine pointer that can hover (desktop mouse/trackpad) and no reduced-motion preference. */
export function useFinePointer() {
  const [fine, setFine] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    const m = window.matchMedia("(hover: hover) and (pointer: fine)");
    const set = () => setFine(m.matches);
    set(); m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  return fine && !reduce;
}

/** Wraps a CTA and pulls it a few pixels toward the cursor on desktop. */
export function Magnetic({ children, strength = 6, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const fine = useFinePointer();
  return (
    <span ref={ref} className={`inline-flex transition-transform duration-300 ease-[var(--ease-out-soft)] ${className}`}
      onMouseMove={(e) => {
        if (!fine || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * 2 * strength, y = ((e.clientY - r.top) / r.height - 0.5) * 2 * strength;
        ref.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }}
      onMouseLeave={() => { if (ref.current) ref.current.style.transform = ""; }}>
      {children}
    </span>
  );
}

/**
 * Layered hero card: a slow looped float (CSS), plus mouse parallax (max `depth` px) and a 3D tilt (max 6deg) on desktop.
 * The parallax listens on the nearest [data-parallax-scope] so cards move together with the cursor over the hero.
 */
export function FloatingCard({ children, depth = 10, delay = 0, className = "", slow = false }: { children: ReactNode; depth?: number; delay?: number; className?: string; slow?: boolean }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  useEffect(() => {
    if (!fine) return;
    const scope = outer.current?.closest("[data-parallax-scope]") as HTMLElement | null;
    if (!scope) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = scope.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        if (outer.current) outer.current.style.translate = `${(nx * depth).toFixed(1)}px ${(ny * depth).toFixed(1)}px`;
      });
    };
    const leave = () => { if (outer.current) outer.current.style.translate = ""; };
    scope.addEventListener("pointermove", move); scope.addEventListener("pointerleave", leave);
    return () => { scope.removeEventListener("pointermove", move); scope.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); };
  }, [fine, depth]);
  return (
    <div ref={outer} className={`transition-[translate] duration-500 ease-out ${className}`}>
      <div className={slow ? "animate-float-slow" : "animate-float"} style={{ animationDelay: `${delay}s` }}>
        <div ref={inner} className="transition-transform duration-300 ease-out [transform-style:preserve-3d]"
          onMouseMove={(e) => {
            if (!fine || !inner.current) return;
            const r = inner.current.getBoundingClientRect();
            const rx = -((e.clientY - r.top) / r.height - 0.5) * 12, ry = ((e.clientX - r.left) / r.width - 0.5) * 12; // ±6deg
            inner.current.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
          }}
          onMouseLeave={() => { if (inner.current) inner.current.style.transform = ""; }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Counts up to `to` once it scrolls into view (instant for reduced motion). */
export function CountUp({ to, pad = 2, className = "" }: { to: number; pad?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (reduce) { setV(to); return; }
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => { const p = Math.min(1, (t - t0) / 900); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [to, reduce]);
  return <span ref={ref} className={className}>{String(v).padStart(pad, "0")}</span>;
}

/** Alias kept for callers: false on the server and first client render, so markup always hydrates identically. */
export const useReducedMotionSafe = useReducedMotion;
