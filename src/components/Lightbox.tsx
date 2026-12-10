"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { ProductImage } from "./ProductImage";
import { useDialog } from "./useDialog";
import type { ProductImage as Img } from "@/server/images";

/** Full-screen gallery. Arrow keys / buttons / swipe move between images, Esc closes, pinch zoom is native (touch-action). */
export function Lightbox({ images, count, start, hue, kind, name, onClose }: { images: Img[]; count: number; start: number; hue: number; kind: string; name: string; onClose: (i: number) => void }) {
  const [i, setI] = useState(start);
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const close = useCallback(() => onClose(i), [onClose, i]);
  useDialog(ref, true, close);
  const go = useCallback((d: number) => setI((x) => (x + d + count) % count), [count]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [go]);
  return createPortal(
    <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={`${name}: image ${i + 1} of ${count}`} className="fixed inset-0 z-[80] flex flex-col bg-studio/95 text-paper"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <div className="flex items-center justify-between px-4 py-3">
        <p className="eyebrow tabular-nums" aria-live="polite">{String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</p>
        <button onClick={close} aria-label="Close gallery" data-autofocus className="flex h-11 w-11 items-center justify-center rounded-sm hover:bg-paper/10"><X size={22} /></button>
      </div>
      <div className="relative flex-1 touch-pinch-zoom" onTouchStart={(e) => { if (e.touches.length === 1) touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}>
        <div className="absolute inset-4 mx-auto max-w-4xl sm:inset-8">
          <motion.div key={i} className="relative h-full w-full" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}>
            <ProductImage images={images} index={i} view={i} hue={hue} kind={kind} name={`${name}, image ${i + 1}`} sizes="(min-width: 1024px) 900px, 100vw" className="!object-contain" />
          </motion.div>
        </div>
        {count > 1 && <>
          <button onClick={() => go(-1)} aria-label="Previous image" className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-paper/10 hover:bg-paper hover:text-ink sm:left-6"><ArrowLeft size={20} /></button>
          <button onClick={() => go(1)} aria-label="Next image" className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-paper/10 hover:bg-paper hover:text-ink sm:right-6"><ArrowRight size={20} /></button>
        </>}
      </div>
    </motion.div>,
    document.body,
  );
}
