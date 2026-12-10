"use client";
import { useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import { useCart } from "./CartProvider";

/** Small "Add" for the hero product card; flies a thumbnail to the bag. */
export function HeroAdd({ variantId, name, src }: { variantId: number; name: string; src?: string }) {
  const { add } = useCart();
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button ref={ref} onClick={() => add(variantId, 1, false, { from: ref.current!.closest("[data-card]")!.getBoundingClientRect(), src, label: name })}
      className="flex h-11 items-center gap-1 rounded-sm bg-ink px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-paper transition hover:bg-accent-dark" aria-label={`Add ${name} to bag`}>
      <Plus size={14} /> Add
    </button>
  );
}

/** Image that drifts slower than the page (transform only). Static for reduced motion. */
export function Parallax({ children, amount = 60, className = "" }: { children: React.ReactNode; amount?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, visible = false;
    const tick = () => {
      const el = ref.current, i = inner.current; if (!el || !i) return;
      const r = el.getBoundingClientRect();
      const p = (window.innerHeight - r.top) / (window.innerHeight + r.height); // 0 entering .. 1 leaving
      i.style.transform = `translate3d(0, ${((Math.min(1, Math.max(0, p)) * 2 - 1) * amount).toFixed(1)}px, 0)`;
    };
    const on = () => { if (!visible) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) on(); });
    if (ref.current) io.observe(ref.current);
    window.addEventListener("scroll", on, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [amount]);
  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <div ref={inner} className="absolute -inset-y-[70px] inset-x-0 will-change-transform">{children}</div>
    </div>
  );
}
