"use client";
import { ArrowUp } from "lucide-react";

export function BackToTop() {
  return (
    <button onClick={() => { window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); document.getElementById("main")?.focus({ preventScroll: true }); }}
      className="group flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.14em] text-paper/80 hover:text-paper">
      Back to top <span className="flex h-8 w-8 items-center justify-center rounded-full border border-paper/30 transition group-hover:-translate-y-0.5 group-hover:border-paper"><ArrowUp size={14} /></span>
    </button>
  );
}
