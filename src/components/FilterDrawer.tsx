"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { useDialog } from "./useDialog";

/** Filters: a sticky sidebar on desktop, a slide-in drawer on mobile (opened by the toolbar's Filters button). */
export function FilterDrawer({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 1023px)");
    const set = () => setMobile(m.matches); set(); m.addEventListener("change", set);
    const on = () => setOpen(true); window.addEventListener("ak:filters", on);
    return () => { m.removeEventListener("change", set); window.removeEventListener("ak:filters", on); };
  }, []);
  useDialog(ref, open && mobile, () => setOpen(false));
  return (
    <>
      {open && mobile && <div className="fixed inset-0 z-50 bg-night/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div ref={ref} id="filters" role={open && mobile ? "dialog" : undefined} aria-modal={open && mobile ? true : undefined} aria-label="Filters"
        className={`lg:sticky lg:top-36 lg:block lg:self-start ${open ? "fixed inset-y-0 left-0 z-50 block w-[86vw] max-w-sm overflow-y-auto bg-paper p-5 shadow-lift fade-up" : "hidden"}`}>
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <p className="font-display text-2xl">Filters</p>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="flex h-11 w-11 items-center justify-center"><X size={20} /></button>
        </div>
        {children}
      </div>
    </>
  );
}
