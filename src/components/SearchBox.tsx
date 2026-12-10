"use client";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Clock, Search, X } from "lucide-react";

type Sug = { categories: { name: string; slug: string }[]; products: { name: string; slug: string; price: number; category: string; image: string | null }[] };
const RECENT = "ak_recent_search";
const POPULAR = ["Lehenga", "Saree", "Co-ord", "Dress", "Kurta", "Party"];
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** Search panel with live suggestions, recent searches (this device) and popular terms. */
export function SearchBox({ onDone }: { onDone: () => void }) {
  const [q, setQ] = useState("");
  const [sug, setSug] = useState<Sug | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { try { setRecent(JSON.parse(localStorage.getItem(RECENT) || "[]")); } catch { /* ignore */ } input.current?.focus(); }, []);
  useEffect(() => {
    if (q.trim().length < 2) { setSug(null); return; }
    const c = new AbortController();
    const t = setTimeout(() => fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, { signal: c.signal }).then((r) => r.json()).then(setSug).catch(() => {}), 160);
    return () => { clearTimeout(t); c.abort(); };
  }, [q]);
  const go = (term: string) => {
    const t = term.trim(); if (!t) return;
    const next = [t, ...recent.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, 6);
    try { localStorage.setItem(RECENT, JSON.stringify(next)); } catch { /* ignore */ }
    onDone(); router.push(`/search?q=${encodeURIComponent(t)}`);
  };
  return (
    <div className="fade-up border-t border-line bg-paper text-ink">
      <form role="search" className="mx-auto flex max-w-[1360px] items-center gap-3 px-4 py-4 sm:px-8" onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <Search size={18} strokeWidth={1.5} className="text-muted" />
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} className="w-full bg-transparent py-2 font-display text-2xl outline-none placeholder:text-muted/70" placeholder="Search sarees, lehengas, dresses…" aria-label="Search products" autoComplete="off" />
        {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="flex h-10 w-10 items-center justify-center text-muted"><X size={16} /></button>}
        <button className="btn btn-dark">Search</button>
      </form>
      <div className="mx-auto grid max-w-[1360px] gap-8 px-4 pb-8 sm:px-8 md:grid-cols-[220px_1fr]">
        <div className="space-y-6 text-sm">
          {sug && sug.categories.length > 0 && (
            <div><p className="eyebrow text-muted">Categories</p><ul className="mt-2 space-y-1.5">{sug.categories.map((c) => <li key={c.slug}><Link onClick={onDone} href={`/collections/${c.slug}`} className="link-draw">{c.name}</Link></li>)}</ul></div>
          )}
          {!sug && recent.length > 0 && (
            <div><p className="eyebrow flex items-center justify-between text-muted">Recent searches <button type="button" className="normal-case tracking-normal underline" onClick={() => { setRecent([]); try { localStorage.removeItem(RECENT); } catch { /* ignore */ } }}>Clear</button></p>
              <ul className="mt-2 space-y-1.5">{recent.map((r) => <li key={r}><button type="button" onClick={() => go(r)} className="link-draw flex items-center gap-2"><Clock size={13} className="text-muted" />{r}</button></li>)}</ul></div>
          )}
          {!sug && <div><p className="eyebrow text-muted">Popular</p><div className="mt-2 flex flex-wrap gap-2">{POPULAR.map((p) => <button type="button" key={p} onClick={() => go(p)} className="border border-line px-3 py-1.5 text-xs hover:border-ink">{p}</button>)}</div></div>}
        </div>
        <div>
          {sug && sug.products.length > 0 && (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" aria-label="Suggested products">
              {sug.products.map((p) => (
                <li key={p.slug}><Link onClick={onDone} href={`/products/${p.slug}`} className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden bg-linen">{p.image && <Image src={p.image} alt="" fill sizes="180px" className="object-cover transition duration-700 group-hover:scale-105" />}</div>
                  <p className="mt-2 truncate text-sm">{p.name}</p><p className="text-xs text-muted">{inr(p.price)}</p>
                </Link></li>
              ))}
            </ul>
          )}
          {sug && !sug.products.length && !sug.categories.length && <p className="text-sm text-muted">No matches for “{q}”. Try “saree”, “co-ord” or “party”.</p>}
          {sug && sug.products.length > 0 && <button type="button" onClick={() => go(q)} className="mt-5 text-xs uppercase tracking-[0.2em] underline underline-offset-4">See all results for “{q}”</button>}
        </div>
      </div>
    </div>
  );
}
