"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export interface CartItem { variantId: number; qty: number }
/** Where the add-to-bag flight starts: the source element's rect and an image to fly (optional). */
export interface Fly { from: DOMRect; src?: string; label?: string }
interface Ctx {
  items: CartItem[]; count: number; open: boolean; setOpen: (v: boolean) => void;
  add: (variantId: number, qty?: number, openDrawer?: boolean, fly?: Fly) => void;
  bump: number; toast: { id: number; text: string } | null; dismissToast: () => void;
  setQty: (variantId: number, qty: number) => void; remove: (variantId: number) => void; clear: () => void;
  swap: (fromVariant: number, toVariant: number) => void;
  wishlist: number[]; toggleWish: (productId: number) => void; ready: boolean;
}
const CartCtx = createContext<Ctx | null>(null);
export const useCart = () => { const c = useContext(CartCtx); if (!c) throw new Error("CartProvider missing"); return c; };

/** Add-to-bag flight: a thumbnail arcs from the source to the bag icon (Web Animations API, transform + opacity only). */
function flyToBag(fly: Fly, to: DOMRect, done: () => void) {
  const size = 56;
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;z-index:70;pointer-events:none;border-radius:6px;overflow:hidden;background:#eadfd0 center/cover no-repeat;box-shadow:var(--shadow-lift)`;
  if (fly.src) el.style.backgroundImage = `url("${fly.src.replace(/"/g, "")}")`;
  document.body.appendChild(el);
  const x0 = fly.from.left + fly.from.width / 2 - size / 2, y0 = fly.from.top + fly.from.height / 2 - size / 2;
  const x1 = to.left + to.width / 2 - size / 2, y1 = to.top + to.height / 2 - size / 2;
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 80;
  const a = el.animate([
    { transform: `translate3d(${x0}px, ${y0}px, 0) scale(1)`, opacity: 1 },
    { transform: `translate3d(${mx}px, ${my}px, 0) scale(.9)`, opacity: 1, offset: 0.45 },
    { transform: `translate3d(${x1}px, ${y1}px, 0) scale(.25)`, opacity: 0.4 },
  ], { duration: 600, easing: "cubic-bezier(.5,0,.3,1)" });
  a.onfinish = () => { el.remove(); done(); };
  a.oncancel = () => { el.remove(); done(); };
}

function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function save(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable */ } }

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [bump, setBump] = useState(0);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    setItems(load<CartItem[]>("ak_cart", []));
    setWishlist(load<number[]>("ak_wish", []));
    setReady(true);
  }, []);
  useEffect(() => { if (ready) save("ak_cart", items); }, [items, ready]);
  useEffect(() => { if (ready) save("ak_wish", wishlist); }, [wishlist, ready]);

  const add = useCallback((variantId: number, qty = 1, openDrawer = true, fly?: Fly) => {
    setItems((cur) => {
      const f = cur.find((i) => i.variantId === variantId);
      return f ? cur.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(20, i.qty + qty) } : i)) : [...cur, { variantId, qty }];
    });
    const target = typeof document !== "undefined" ? document.getElementById("bag-target") : null;
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (fly && target && !reduce && typeof Element.prototype.animate === "function") {
      flyToBag(fly, target.getBoundingClientRect(), () => { setBump((b) => b + 1); if (openDrawer) setOpen(true); });
    } else {
      setBump((b) => b + 1);
      if (openDrawer) setOpen(true);
    }
    if (!openDrawer && fly?.label) { const id = Date.now(); setToast({ id, text: `${fly.label} added to your bag` }); setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 3500); }
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);
  const setQty = useCallback((variantId: number, qty: number) =>
    setItems((cur) => (qty <= 0 ? cur.filter((i) => i.variantId !== variantId) : cur.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(20, qty) } : i)))), []);
  const remove = useCallback((variantId: number) => setItems((c) => c.filter((i) => i.variantId !== variantId)), []);
  const clear = useCallback(() => setItems([]), []);
  // Change size/colour of a bag line, merging into an existing line of the new variant if present.
  const swap = useCallback((from: number, to: number) => setItems((cur) => {
    const line = cur.find((i) => i.variantId === from); if (!line || from === to) return cur;
    const rest = cur.filter((i) => i.variantId !== from);
    const existing = rest.find((i) => i.variantId === to);
    return existing ? rest.map((i) => (i.variantId === to ? { ...i, qty: Math.min(20, i.qty + line.qty) } : i)) : [...rest, { variantId: to, qty: line.qty }];
  }), []);
  const toggleWish = useCallback((id: number) => setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id])), []);

  const value = useMemo(() => ({
    items, count: items.reduce((a, i) => a + i.qty, 0), open, setOpen, add, setQty, remove, clear, swap, wishlist, toggleWish, ready, bump, toast, dismissToast,
  }), [items, open, add, setQty, remove, clear, swap, wishlist, toggleWish, ready, bump, toast, dismissToast]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}
