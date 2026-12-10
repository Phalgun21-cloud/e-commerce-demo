"use client";
import { useEffect, useRef, type ReactNode } from "react";

/*
 * Scroll reveals without an animation library: an IntersectionObserver adds `is-in` once, CSS does the
 * 16px rise + fade (transform/opacity only). Content is visible without JS (the hidden state only applies
 * under html.js), and prefers-reduced-motion skips the movement.
 */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("is-in"); io.disconnect(); } }, { rootMargin: "0px 0px -60px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

export function Reveal({ children, delay = 0, className = "", as = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) {
  const ref = useReveal<HTMLDivElement>();
  const Tag = as as "div";
  return <Tag ref={ref} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}s` } : undefined}>{children}</Tag>;
}

/** Children marked with RevealItem rise in sequence (CSS stagger via --i). */
export function RevealGroup({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useReveal<HTMLDivElement>();
  return <div ref={ref} className={`reveal-group ${className}`}>{children}</div>;
}
export function RevealItem({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`reveal-item ${className}`}>{children}</div>;
}
