"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Thin lime bar at the top while a page is loading, so every click gets instant feedback. */
export function NavProgress() {
  const path = usePathname();
  const sp = useSearchParams();
  const [w, setW] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      setW(12);
      if (timer.current) clearInterval(timer.current);
      timer.current = setInterval(() => setW((v) => (v < 85 ? v + (90 - v) * 0.12 : v)), 180);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  useEffect(() => {
    if (timer.current) { clearInterval(timer.current); timer.current = null; }
    setW((v) => (v > 0 ? 100 : 0));
    const t = setTimeout(() => setW(0), 350);
    return () => clearTimeout(t);
  }, [path, sp]);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]">
      <div className="h-full bg-lime shadow-[0_0_10px_var(--color-lime)] transition-[width,opacity] duration-300 ease-out" style={{ width: `${w}%`, opacity: w > 0 && w < 100 ? 1 : 0 }} />
    </div>
  );
}
