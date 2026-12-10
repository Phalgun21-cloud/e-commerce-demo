"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useReducedMotionSafe as useReducedMotion } from "./motion";
import { ArrowRight, Heart, Menu, Pause, Play, Search, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { useDialog } from "./useDialog";
import { SearchBox } from "./SearchBox";

const WESTERN: [string, string][] = [["Oversized Tees", "tees"], ["Hoodies", "hoodies"], ["Cargo Pants", "cargo"], ["Denim", "denim"], ["Jackets", "jackets"], ["Shirts & Tops", "shirts"], ["Dresses", "dresses"], ["Co-ord Sets", "co-ords"]];
const MEGA: Record<string, { href: string; cats: [string, string][]; img: string; alt: string; feature: string; featureHref: string; edits: [string, string][] }> = {
  "Western": { href: "/collections/western", cats: WESTERN, img: "/images/editorial/western-identity.webp", alt: "Model in an oversized black tee and cargo pants", feature: "Streetwear", featureHref: "/collections/streetwear",
    edits: [["New in western", "/collections/western?sort=newest"], ["Streetwear", "/collections/streetwear"], ["Essentials", "/collections/essentials"], ["The Denim Edit", "/collections/denim-edit"]] },
};
const NAV: [string, string][] = [["New Arrivals", "/collections/new-arrivals"], ["Western", "/collections/western"], ["Streetwear", "/collections/streetwear"], ["Bestsellers", "/collections/bestsellers"], ["Collections", "/collections"], ["About", "/about"]];

function Marquee({ offers }: { offers: string[] }) {
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const row = offers.map((o, i) => <span key={i} className="flex shrink-0 items-center gap-10 pr-10"><span>{o}</span><span aria-hidden="true" className="text-accent">—</span></span>);
  return (
    <div className="relative z-50 flex items-center bg-studio text-[10px] uppercase tracking-[0.24em] text-paper/90">
      <p className="sr-only">{offers.join(". ")}</p>
      <div className="relative flex-1 overflow-hidden py-2" aria-hidden="true">
        {reduce ? <div className="text-center">{offers[0]}</div> : (
          <div className="flex w-max animate-marquee" style={{ animationPlayState: paused ? "paused" : "running" }}>{row}{row}{row}{row}</div>
        )}
      </div>
      {!reduce && <button onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play announcements" : "Pause announcements"} className="flex h-8 w-10 shrink-0 items-center justify-center text-paper/80 hover:text-paper">{paused ? <Play size={12} /> : <Pause size={12} />}</button>}
    </div>
  );
}

export function Header({ name, offers }: { name: string; offers: string[] }) {
  const cart = useCart();
  const { setOpen, bump, toast, dismissToast } = cart;
  // The header hydrates inside a Suspense boundary, possibly after the cart loaded from localStorage.
  // Render server-equal values until this component has mounted, then show the real counts.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? cart.count : 0;
  const wishlist = mounted ? cart.wishlist : [];
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hide, setHide] = useState(false);
  const [mega, setMega] = useState<string | null>(null);
  const closeT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const menuRef = useRef<HTMLDivElement>(null);
  useDialog(menuRef, menu, () => setMenu(false));

  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      // Hide while scrolling down past the fold, reveal as soon as the user scrolls up.
      if (Math.abs(y - last) > 6) { setHide(y > last && y > 420); last = y; }
    };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setMenu(false); setSearch(false); setMega(null); }, [path, sp]);
  useEffect(() => {
    if (!mega) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && setMega(null);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [mega]);

  // On the homepage the header floats transparent over the hero until you scroll or open a panel.
  const overlay = path === "/" && !scrolled && !mega && !search;
  const openMega = (k: string | null) => { if (closeT.current) clearTimeout(closeT.current); setMega(k); };
  const leaveMega = () => { closeT.current = setTimeout(() => setMega(null), 160); };
  const isActive = (h: string) => { const [p, q] = h.split("?"); return p === "/" ? path === "/" : (path === p || (p !== "/collections" && path.startsWith(p + "/"))) && (!q || sp.toString() === q); };
  const iconBtn = `relative flex h-11 w-11 items-center justify-center transition-colors ${"hover:text-accent-dark"}`;

  return (
    <>
      <Marquee offers={offers} />
      <header onMouseLeave={leaveMega}
        className={`sticky top-0 z-40 transition-[background-color,color,box-shadow,border-color,transform] duration-500 ${hide && !menu && !mega && !search ? "-translate-y-full" : ""} ${overlay ? "on-dark border-b border-transparent bg-transparent text-white" : `border-b border-line bg-paper/95 text-ink backdrop-blur-[3px] ${scrolled ? "shadow-[0_10px_30px_-24px_rgb(22_20_18/0.5)]" : ""}`}`}>
        <div className={`mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 transition-[height] duration-500 sm:px-8 ${scrolled ? "h-14" : "h-[74px]"}`}>
          <div className="flex items-center gap-1">
            <button className="-ml-2 flex h-11 w-11 items-center justify-center lg:hidden" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><Menu size={21} strokeWidth={1.5} /></button>
            <Link href="/" className={`whitespace-nowrap font-display uppercase tracking-[0.28em] transition-[font-size] duration-500 ${scrolled ? "text-lg" : "text-lg sm:text-[1.45rem]"}`} aria-label={`${name}, home`}><span className="font-extrabold italic tracking-[0.06em]">{name.split(" ")[0]}</span>{name.includes(" ") && <span className="ml-2 hidden text-[0.55em] tracking-[0.3em] opacity-70 sm:inline">{name.split(" ").slice(1).join(" ")}</span>}</Link>
          </div>
          <nav aria-label="Main" className="hidden items-center gap-6 lg:flex xl:gap-8">
            {NAV.map(([l, h]) => {
              const hasMega = !!MEGA[l];
              return (
                <Link key={l} href={h} aria-current={isActive(h) ? "page" : undefined} aria-expanded={hasMega ? mega === l : undefined} aria-haspopup={hasMega ? "true" : undefined}
                  onMouseEnter={() => openMega(hasMega ? l : null)} onFocus={() => openMega(hasMega ? l : null)}
                  className="group relative whitespace-nowrap py-3 text-[11px] uppercase tracking-[0.2em]">
                  {l}
                  <span aria-hidden="true" className={`absolute bottom-1.5 left-0 h-px w-full origin-left bg-current transition-transform duration-500 ease-[var(--ease-out-soft)] ${mega === l || isActive(h) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center justify-end">
            <button className={iconBtn} aria-label="Search" aria-expanded={search} onClick={() => setSearch((s) => !s)}><Search size={19} strokeWidth={1.5} /></button>
            <Link href="/account" className={`${iconBtn} hidden sm:flex`} aria-label="Account"><User size={19} strokeWidth={1.5} /></Link>
            <Link href="/wishlist" className={iconBtn} aria-label={`Wishlist, ${wishlist.length} items`}>
              <Heart size={19} strokeWidth={1.5} />{wishlist.length > 0 && <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-accent" />}
            </Link>
            <button id="bag-target" className={iconBtn} aria-label={`Shopping bag, ${count} items`} onClick={() => setOpen(true)}>
              <ShoppingBag size={19} strokeWidth={1.5} />
              {count > 0 && <span key={bump} className="pop absolute right-0.5 top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-ink px-1 text-[10px] font-medium text-white">{count}</span>}
            </button>
          </div>
        </div>

        {/* Mega menu */}
        {mega && MEGA[mega] && (
          <div onMouseEnter={() => openMega(mega)} className="fade-up absolute inset-x-0 top-full hidden border-b border-line bg-paper text-ink shadow-[0_30px_60px_-40px_rgb(48_39_33/0.45)] lg:block" role="region" aria-label={`${mega} menu`}>
            <div className="mx-auto grid max-w-[1360px] grid-cols-[1.2fr_1fr_1.4fr] gap-10 px-8 py-10">
              <div>
                <p className="eyebrow text-muted">Shop {mega}</p>
                <ul className="mt-4 grid grid-cols-1 gap-y-2">
                  <li><Link href={MEGA[mega].href} className="link-draw font-display text-2xl">All {mega.toLowerCase()}</Link></li>
                  {MEGA[mega].cats.map(([l, sl]) => <li key={sl}><Link href={`/collections/${sl}`} className="link-draw font-display text-2xl">{l}</Link></li>)}
                </ul>
              </div>
              <div>
                <p className="eyebrow text-muted">Edits</p>
                <ul className="mt-4 space-y-3 text-sm">{MEGA[mega].edits.map(([l, h]) => <li key={l}><Link href={h} className="link-draw uppercase tracking-[0.16em]">{l}</Link></li>)}</ul>
                <p className="eyebrow mt-8 text-muted">Help</p>
                <ul className="mt-4 space-y-3 text-sm"><li><Link href="/size-guide" className="link-draw uppercase tracking-[0.16em]">Size guide</Link></li></ul>
              </div>
              <Link href={MEGA[mega].featureHref} className="group relative block aspect-[16/11] overflow-hidden bg-linen">
                <Image src={MEGA[mega].img} alt={MEGA[mega].alt} fill sizes="560px" className="object-cover transition-transform duration-[1400ms] group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-studio/60 to-transparent" />
                <span className="absolute bottom-5 left-5 text-paper"><span className="eyebrow block text-paper/80">Featured</span><span className="mt-1 flex items-center gap-2 font-display text-3xl">{MEGA[mega].feature} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></span></span>
              </Link>
            </div>
          </div>
        )}

        {search && <SearchBox onDone={() => setSearch(false)} />}
        {toast && (
          <div role="status" className="fade-up absolute right-4 top-full mt-2 flex max-w-[calc(100vw-2rem)] items-center gap-3 bg-ink py-2 pl-4 pr-2 text-sm text-paper shadow-lift sm:right-8">
            <span className="truncate">{toast.text}</span>
            <button onClick={() => { dismissToast(); setOpen(true); }} className="shrink-0 px-2 py-2 text-xs uppercase tracking-wider underline-offset-2 hover:underline">View bag</button>
            <button onClick={dismissToast} aria-label="Dismiss" className="flex h-8 w-8 shrink-0 items-center justify-center"><X size={14} /></button>
          </div>
        )}
      </header>

      {menu && (
        <div ref={menuRef} className="fixed inset-0 z-50 overflow-y-auto bg-paper lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex h-16 items-center justify-between border-b border-line px-4">
            <span className="font-display text-xl font-extrabold uppercase italic tracking-[0.06em]">{name.split(" ")[0]}</span>
            <button className="flex h-11 w-11 items-center justify-center" aria-label="Close menu" onClick={() => setMenu(false)}><X size={22} /></button>
          </div>
          <nav className="flex flex-col px-6 py-4" aria-label="Mobile">
            {NAV.filter(([l]) => !MEGA[l]).slice(0, 3).map(([l, h]) => <Link key={l} href={h} onClick={() => setMenu(false)} className="flex items-center justify-between border-b border-line py-4 font-display text-3xl">{l}<ArrowRight size={18} strokeWidth={1.25} /></Link>)}
            {(["Western"] as const).map((k) => (
              <details key={k} className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-display text-3xl [&::-webkit-details-marker]:hidden">Shop by category<span className="text-2xl transition group-open:rotate-45">+</span></summary>
                <ul className="pb-4">
                  <li><Link href={MEGA[k].href} onClick={() => setMenu(false)} className="block py-2 text-sm uppercase tracking-[0.16em]">Shop all</Link></li>
                  {MEGA[k].cats.map(([l, sl]) => <li key={sl}><Link href={`/collections/${sl}`} onClick={() => setMenu(false)} className="block py-2 text-sm uppercase tracking-[0.16em]">{l}</Link></li>)}
                </ul>
              </details>
            ))}
            {[["About", "/about"], ["Size Guide", "/size-guide"], ["Track Order", "/track-order"], ["Account", "/account"]].map(([l, h]) => (
              <Link key={l} href={h} onClick={() => setMenu(false)} className="flex items-center justify-between border-b border-line py-4 font-display text-2xl">{l}<ArrowRight size={18} strokeWidth={1.25} /></Link>
            ))}
          </nav>
          <div className="grid grid-cols-2 gap-3 px-6 pb-10">
            {([["Streetwear", "/collections/streetwear", "/images/collections/col-streetwear.webp"], ["New In", "/collections/new-arrivals", "/images/collections/col-new.webp"]] as const).map(([k, h, img]) => (
              <Link key={k} href={h} onClick={() => setMenu(false)} className="relative aspect-[3/4] overflow-hidden bg-linen">
                <Image src={img} alt="" fill sizes="45vw" className="object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-studio/60 to-transparent" />
                <span className="absolute bottom-3 left-3 font-display text-2xl text-paper">{k}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
