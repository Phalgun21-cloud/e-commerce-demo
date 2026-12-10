"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useReducedMotionSafe } from "./motion";

const COLORS = ["#b5532f", "#3f7f7b", "#e2b33b", "#eadfd0", "#26231f"];

/** Calm success moment: a drawn check mark and a short, light paper-confetti burst (skipped for reduced motion). */
export function Celebrate() {
  const reduce = useReducedMotionSafe();
  const [bits, setBits] = useState<{ x: number; r: number; d: number; c: string; w: number }[]>([]);
  useEffect(() => {
    if (reduce) return;
    setBits(Array.from({ length: 26 }, (_, i) => ({ x: (Math.random() - 0.5) * 320, r: (Math.random() - 0.5) * 540, d: Math.random() * 0.25, c: COLORS[i % COLORS.length], w: 5 + Math.random() * 5 })));
  }, [reduce]);
  return (
    <div className="relative mx-auto h-20 w-20" aria-hidden="true">
      <svg viewBox="0 0 80 80" className="h-20 w-20">
        <motion.circle cx="40" cy="40" r="36" fill="none" stroke="var(--color-teal)" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: "easeOut" }} />
        <motion.path d="M25 41l10 10 20-22" fill="none" stroke="var(--color-teal-dark)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.5, ease: "easeOut" }} />
      </svg>
      {bits.map((b, i) => (
        <motion.span key={i} className="absolute left-1/2 top-1/2 block rounded-[1px]" style={{ width: b.w, height: b.w * 0.6, background: b.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: b.x, y: [0, -110 - Math.abs(b.x) * 0.2, 160], opacity: [1, 1, 0], rotate: b.r }}
          transition={{ duration: 1.6, delay: 0.55 + b.d, ease: [0.2, 0.7, 0.4, 1] }} />
      ))}
    </div>
  );
}
