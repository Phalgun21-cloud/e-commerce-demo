"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, ShoppingBag, User } from "lucide-react";
import { useCart } from "./CartProvider";

/** App-style bottom navigation on phones. */
export function TabBar() {
  const path = usePathname();
  const { count, wishlist, setOpen } = useCart();
  if (path.startsWith("/checkout")) return null;
  const tab = (href: string, label: string, Icon: typeof Home, badge = 0) => {
    const on = href === "/" ? path === "/" : path.startsWith(href);
    return (
      <Link href={href} aria-current={on ? "page" : undefined} className={`relative flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] ${on ? "text-lime" : "text-white/70"}`}>
        <Icon size={20} strokeWidth={1.8} />{label}
        {badge > 0 && <span className="absolute right-[26%] top-1 min-w-4 rounded-full bg-lime px-1 text-center text-[9px] leading-4 text-ink">{badge}</span>}
      </Link>
    );
  };
  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {tab("/", "Home", Home)}
      {tab("/collections/all", "Shop", LayoutGrid)}
      {tab("/wishlist", "Wishlist", Heart, wishlist.length)}
      {tab("/account", "Account", User)}
      <button onClick={() => setOpen(true)} className="relative flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/70">
        <ShoppingBag size={20} strokeWidth={1.8} />Bag
        {count > 0 && <span className="absolute right-[26%] top-1 min-w-4 rounded-full bg-lime px-1 text-center text-[9px] leading-4 text-ink">{count}</span>}
      </button>
    </nav>
  );
}
