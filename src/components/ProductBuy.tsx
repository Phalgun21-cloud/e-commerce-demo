"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Lock, MessageCircle, Minus, Plus, RotateCcw, Truck } from "lucide-react";
import { useCart } from "./CartProvider";
import { waLink } from "@/lib/wa";
import { inr, swatch } from "./swatch";

interface V { id: number; label: string; colour: string; stock: number }

function SizeGuide() {
  return <a href="/size-guide" target="_blank" rel="noopener" className="text-xs normal-case tracking-normal text-ink underline underline-offset-4">Size guide</a>;
}

export function ProductBuy({ productId, name, price, compare, variants, wa, slug, imageCount, firstImage, customStitching = false, delivery }: {
  productId: number; name: string; price: number; compare: number | null; variants: V[]; wa: string; slug: string; imageCount: number; firstImage?: string;
  customStitching?: boolean; delivery?: { standard: string; express: string; expressFee: number; freeAbove: number };
}) {
  const first = variants.find((v) => v.stock > 0) || variants[0];
  const [vid, setVid] = useState(first.id);
  const [qty, setQty] = useState(1);
  const [pin, setPin] = useState("");
  const [pinRes, setPinRes] = useState<{ ok: boolean; serviceable: boolean; message: string; codAvailable: boolean } | null>(null);
  const [showBar, setShowBar] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);
  const { add, toggleWish, wishlist } = useCart();
  const router = useRouter();
  const v = variants.find((x) => x.id === vid)!;
  const out = v.stock <= 0;
  const liked = wishlist.includes(productId);
  const sale = compare && compare > price;
  const colours = [...new Set(variants.map((x) => x.colour).filter((c) => c && c !== "Assorted"))];
  const labels = [...new Set(variants.map((x) => x.label))];
  const useMatrix = colours.length > 1 && labels.length > 1;

  useEffect(() => {
    try {
      const cur: number[] = JSON.parse(localStorage.getItem("ak_recent") || "[]");
      localStorage.setItem("ak_recent", JSON.stringify([productId, ...cur.filter((i) => i !== productId)].slice(0, 8)));
    } catch { /* ignore */ }
  }, [productId]);
  useEffect(() => { setQty((q) => Math.min(q, Math.max(1, v.stock))); }, [v.stock]);
  // Floating mobile buy bar appears once the main Add button scrolls out of view.
  useEffect(() => {
    const el = addRef.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--buybar", showBar ? "72px" : "0px");
    return () => { document.documentElement.style.removeProperty("--buybar"); };
  }, [showBar]);

  const choose = (id: number) => {
    setVid(id);
    // Switch the gallery to the image for this colour where one exists (variant order = image order).
    const x = variants.find((y) => y.id === id)!;
    const idx = colours.length > 1 ? colours.indexOf(x.colour) : -1;
    if (idx >= 0 && idx < imageCount) window.dispatchEvent(new CustomEvent("ak:variant-image", { detail: idx }));
  };
  const addToBag = () => {
    const media = document.getElementById("product-media");
    add(vid, qty, true, media ? { from: media.getBoundingClientRect(), src: firstImage } : undefined);
  };
  const url = typeof window !== "undefined" ? `${location.origin}/products/${slug}` : `/products/${slug}`;
  const stockNote = (x: V) => (x.stock <= 0 ? "sold out" : x.stock <= 5 ? `only ${x.stock} left` : "in stock");

  return (
    <div>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-3 text-2xl">
        <span className="font-medium">{inr(price)}</span>
        {sale && <><span className="text-base text-muted line-through">{inr(compare!)}</span><span className="rounded-xs bg-accent-dark px-2 py-0.5 text-xs font-medium uppercase tracking-wider text-white">Save {inr(compare! - price)}</span></>}
      </p>
      <p className="text-xs text-muted">Inclusive of GST</p>

      {colours.length > 1 && (
        <fieldset className="mt-6">
          <legend className="label">Colour: <span className="normal-case tracking-normal text-ink">{v.colour}</span></legend>
          <div className="flex flex-wrap gap-2">
            {colours.map((c) => {
              const target = variants.find((x) => x.colour === c && (!useMatrix || x.label === v.label)) || variants.find((x) => x.colour === c)!;
              const on = v.colour === c;
              return (
                <label key={c} title={`${c}, ${stockNote(target)}`} className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition ${on ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : "ring-1 ring-line hover:ring-ink"} ${target.stock <= 0 ? "opacity-50" : ""}`}>
                  <input type="radio" name="colour" className="sr-only" checked={on} onChange={() => choose(target.id)} aria-label={`${c}, ${stockNote(target)}`} />
                  <span className="h-8 w-8 rounded-full" style={{ background: swatch(c) }} aria-hidden="true" />
                  {target.stock <= 0 && <span aria-hidden="true" className="absolute h-px w-9 rotate-45 bg-ink/60" />}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset className="mt-6">
        <legend className="label flex w-full items-center justify-between">{variants.every((x) => x.label === "One size") ? "Option" : "Size"}
          {!variants.every((x) => x.label === "One size") && <SizeGuide />}</legend>
        <div className="flex flex-wrap gap-2">
          {(useMatrix ? variants.filter((x) => x.colour === v.colour) : variants).map((x) => (
            <label key={x.id} className={`flex min-h-11 cursor-pointer items-center rounded-xs border px-4 text-sm transition ${x.id === vid ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"} ${x.stock <= 0 ? "text-muted line-through decoration-ink/40" : ""}`}>
              <input type="radio" name="variant" className="sr-only" checked={x.id === vid} onChange={() => choose(x.id)} />
              {x.label}{!useMatrix && colours.length <= 1 && x.colour && x.colour !== "Assorted" ? ` · ${x.colour}` : ""}{x.stock <= 0 ? " (sold out)" : ""}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="mt-4 flex items-center gap-2 text-sm" aria-live="polite">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${out ? "bg-accent-dark" : v.stock <= 5 ? "bg-[#c98a2b]" : "bg-teal"}`} />
        {out ? <span className="text-accent-dark">Out of stock</span> : v.stock <= 5 ? <span className="text-accent-dark">Only {v.stock} left</span> : <span className="text-muted">In stock, ships in 1–2 working days</span>}
      </p>

      <div className="mt-5 flex items-center gap-3">
        <div className="flex items-center rounded-xs border border-line">
          <button aria-label="Decrease quantity" className="flex h-11 w-11 items-center justify-center" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus size={16} /></button>
          <span className="w-10 text-center tabular-nums" aria-live="polite">{qty}</span>
          <button aria-label="Increase quantity" className="flex h-11 w-11 items-center justify-center" onClick={() => setQty((q) => Math.min(v.stock || 1, q + 1))}><Plus size={16} /></button>
        </div>
        <button onClick={() => toggleWish(productId)} aria-pressed={liked} aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} className="flex h-11 w-11 items-center justify-center rounded-xs border border-line transition hover:border-ink"><Heart size={18} className={liked ? "fill-accent text-accent" : ""} /></button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button ref={addRef} disabled={out} className="btn btn-dark" onClick={addToBag}>Add to bag</button>
        <button disabled={out} className="btn btn-line" onClick={() => { add(vid, qty, false); router.push("/checkout"); }}>Buy now</button>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <a href={waLink(wa, `Hi Checkout Clothing Store, I have a question about ${name} (${v.label}${v.colour ? `, ${v.colour}` : ""}). ${url}`)} target="_blank" rel="noopener noreferrer" className="link-draw inline-flex items-center gap-2"><MessageCircle size={16} /> Ask about this product</a>
        <a href={waLink(wa, `Hi Checkout Clothing Store, which size should I choose for ${name}? My usual size is __. ${url}`)} target="_blank" rel="noopener noreferrer" className="link-draw">Ask about sizing</a>
        {out && <a href={waLink(wa, `Hi Checkout Clothing Store, will ${name} (${v.label}) be available again? ${url}`)} target="_blank" rel="noopener noreferrer" className="link-draw">Enquire about availability</a>}
      </div>
      {customStitching && (
        <div className="mt-5 border border-line bg-[#f6efe5] p-4">
          <p className="text-sm font-medium">Custom stitching available</p>
          <p className="mt-1 text-sm text-muted">This style can be made to your measurements. Share your measurements and preferences and we will confirm timelines before you order.</p>
          <a href={waLink(wa, `Hi Checkout Clothing Store, I would like custom stitching for ${name}. My measurements: Bust __, Waist __, Hip __, Shoulder __, Length __. ${url}`)} target="_blank" rel="noopener noreferrer" className="btn btn-line mt-3">Request custom stitching</a>
        </div>
      )}

      <ul className="mt-6 grid grid-cols-3 gap-2 border-y border-line py-4 text-center text-[11px] uppercase tracking-wider text-muted">
        <li className="flex flex-col items-center gap-1.5"><Lock size={16} className="text-ink" />Secure payment</li>
        <li className="flex flex-col items-center gap-1.5"><Truck size={16} className="text-ink" />Pan-India delivery</li>
        <li className="flex flex-col items-center gap-1.5"><RotateCcw size={16} className="text-ink" />7-day returns</li>
      </ul>

      <div className="mt-5">
        <label htmlFor="pin" className="label">Check delivery</label>
        <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await fetch(`/api/pin?pin=${encodeURIComponent(pin)}`); setPinRes(await r.json()); }}>
          <input id="pin" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="6-digit PIN code" className="field" />
          <button className="btn btn-line">Check</button>
        </form>
        {pinRes && <p role="status" className={`mt-2 text-sm ${pinRes.serviceable ? "text-ink" : "text-accent-dark"}`}>{pinRes.message}{pinRes.serviceable && pinRes.codAvailable ? " Cash on delivery available." : ""}</p>}
        {delivery && <p className="mt-2 text-xs text-muted">Standard delivery {delivery.standard}{delivery.freeAbove ? ` (free above ₹${delivery.freeAbove.toLocaleString("en-IN")})` : ""}. Express {delivery.express}{delivery.expressFee ? ` for ₹${delivery.expressFee}` : ""}.</p>}
      </div>

      {/* Floating mobile buy bar */}
      <div aria-hidden={!showBar} className={`fixed inset-x-0 bottom-16 z-30 border-t border-line bg-paper/95 px-4 py-3 shadow-[0_-10px_30px_-20px_rgb(38_35_31/.4)] backdrop-blur-[3px] transition-transform duration-300 ease-[var(--ease-out-soft)] md:hidden ${showBar ? "translate-y-0" : "pointer-events-none translate-y-full"}`}>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1"><p className="truncate text-sm">{name}</p><p className="text-sm font-medium">{inr(price)} <span className="font-normal text-muted">· {v.label}</span></p></div>
          <button tabIndex={showBar ? 0 : -1} disabled={out} onClick={addToBag} aria-label={`Add ${name} to your bag`} className="btn btn-dark shrink-0 px-5">{out ? "Sold out" : "Add"}</button>
        </div>
      </div>
    </div>
  );
}
