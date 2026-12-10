"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { ProductArt } from "./ProductArt";

export interface UImg { src: string; alt: string; w?: number; h?: number }
const MAX = 8, MAX_BYTES = 5 * 1024 * 1024, TYPES = ["image/jpeg", "image/png", "image/webp"];
const inr = (n: number) => "₹" + (Number.isFinite(n) ? n : 0).toLocaleString("en-IN");

/**
 * Product images: drag-and-drop or pick files, upload to /api/admin/upload (server re-validates and re-encodes),
 * reorder, remove, alt text. The list is submitted with the form as JSON in the hidden "images" field.
 * Also shows a live preview card of how the product appears in the store.
 */
export function ImageUploader({ initial, artHue, artKind }: { initial: UImg[]; artHue: number; artKind: string }) {
  const [imgs, setImgs] = useState<UImg[]>(initial);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState({ name: "", price: 0, compare: 0, hover: false });
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // Live preview follows the surrounding form fields.
  useEffect(() => {
    const form = root.current?.closest("form"); if (!form) return;
    const read = () => {
      const f = new FormData(form);
      setPreview((p) => ({ ...p, name: String(f.get("name") || ""), price: Number(f.get("price")) || 0, compare: Number(f.get("compare_price")) || 0 }));
    };
    // Deferred: setting state synchronously inside the native event would re-render and reset controlled
    // inputs before React's own (root-level) change handling runs.
    const on = () => setTimeout(read, 0);
    read(); form.addEventListener("input", on);
    return () => form.removeEventListener("input", on);
  }, []);

  const upload = async (files: FileList | File[]) => {
    setErr("");
    const list = Array.from(files).slice(0, MAX - imgs.length);
    if (!list.length) { setErr(`You can add up to ${MAX} images.`); return; }
    for (const file of list) {
      if (!TYPES.includes(file.type)) { setErr(`${file.name}: only JPEG, PNG or WebP images are allowed.`); continue; }
      if (file.size > MAX_BYTES) { setErr(`${file.name}: images must be 5 MB or smaller.`); continue; }
      setBusy((b) => b + 1);
      try {
        const fd = new FormData(); fd.append("file", file);
        const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const j = await r.json();
        if (!r.ok) setErr(`${file.name}: ${j.error || "upload failed"}`);
        else setImgs((cur) => [...cur, { src: j.src, w: j.w, h: j.h, alt: file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").slice(0, 120) }]);
      } catch { setErr(`${file.name}: upload failed. Check your connection.`); }
      setBusy((b) => b - 1);
    }
  };
  const moveImg = (i: number, d: number) => setImgs((cur) => { const n = [...cur]; const j = i + d; if (j < 0 || j >= n.length) return cur; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const sale = preview.compare > preview.price && preview.price > 0;

  return (
    <div ref={root} className="grid gap-5 lg:grid-cols-[1fr_220px]">
      <input type="hidden" name="images" value={JSON.stringify(imgs.map(({ src, alt, w, h }) => ({ src, alt, w, h })))} />
      <div>
        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}
          className={`flex flex-col items-center justify-center rounded-md border-2 border-dashed px-4 py-8 text-center transition ${over ? "border-accent bg-accent/5" : "border-line bg-linen/40"}`}>
          {busy > 0 ? <Loader2 className="animate-spin text-muted" size={24} /> : <ImagePlus className="text-muted" size={24} />}
          <p className="mt-2 text-sm">{busy > 0 ? `Uploading ${busy}…` : "Drag images here"}</p>
          <p className="text-xs text-muted">JPEG, PNG or WebP · up to 5 MB each · {imgs.length}/{MAX}</p>
          <button type="button" onClick={() => input.current?.click()} className="btn btn-line mt-3" disabled={imgs.length >= MAX}>Choose files</button>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" aria-label="Upload product images" onChange={(e) => { if (e.target.files) upload(e.target.files); e.target.value = ""; }} />
        </div>
        {err && <p role="alert" className="mt-2 text-sm text-rose-800">{err}</p>}
        {imgs.length > 0 && (
          <ol className="mt-4 space-y-2" aria-label="Product images, in display order">
            {imgs.map((im, i) => (
              <li key={im.src} className="flex items-center gap-3 rounded-sm border border-line bg-white p-2">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-sm bg-linen"><Image src={im.src} alt="" fill sizes="56px" className="object-cover" /></div>
                <div className="min-w-0 flex-1">
                  <label className="label" htmlFor={`alt-${i}`}>Alt text {i === 0 && <span className="text-accent-dark">· main image</span>}</label>
                  <input id={`alt-${i}`} value={im.alt} maxLength={140} onChange={(e) => { const v = e.target.value; setImgs((cur) => cur.map((x, k) => (k === i ? { ...x, alt: v } : x))); }} className="field" placeholder="Describe the photo" />
                </div>
                <div className="flex flex-col">
                  <button type="button" onClick={() => moveImg(i, -1)} disabled={i === 0} aria-label={`Move image ${i + 1} up`} className="flex h-8 w-8 items-center justify-center rounded-sm hover:bg-linen disabled:opacity-30"><ArrowUp size={14} /></button>
                  <button type="button" onClick={() => moveImg(i, 1)} disabled={i === imgs.length - 1} aria-label={`Move image ${i + 1} down`} className="flex h-8 w-8 items-center justify-center rounded-sm hover:bg-linen disabled:opacity-30"><ArrowDown size={14} /></button>
                </div>
                <button type="button" onClick={() => setImgs((cur) => cur.filter((_, k) => k !== i))} aria-label={`Remove image ${i + 1}`} className="flex h-9 w-9 items-center justify-center rounded-sm text-rose-800 hover:bg-rose-50"><Trash2 size={15} /></button>
              </li>
            ))}
          </ol>
        )}
        {!imgs.length && <p className="mt-3 text-xs text-muted">No photos yet: the store shows the generated artwork below until you add one.</p>}
      </div>
      <div>
        <p className="label">Store preview</p>
        <div className="rounded-md bg-[#faf8f4] p-3 shadow-card" onMouseEnter={() => setPreview((p) => ({ ...p, hover: true }))} onMouseLeave={() => setPreview((p) => ({ ...p, hover: false }))}>
          <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-linen">
            {imgs[0] ? <Image src={(preview.hover && imgs[1] ? imgs[1] : imgs[0]).src} alt="" fill sizes="200px" className="object-cover transition duration-500" /> : <ProductArt hue={artHue} kind={artKind} label="" className="absolute inset-0 h-full w-full" />}
            {sale && <span className="absolute left-2 top-2 rounded-xs bg-accent-dark px-1.5 py-0.5 text-[10px] font-medium uppercase text-white">Sale {Math.round(((preview.compare - preview.price) / preview.compare) * 100)}%</span>}
          </div>
          <p className="mt-2 font-[family-name:var(--font-serif)] text-base leading-snug">{preview.name || "Product name"}</p>
          <p className="text-xs">{inr(preview.price)}{sale && <span className="ml-1.5 text-muted line-through">{inr(preview.compare)}</span>}</p>
        </div>
        <p className="mt-2 text-xs text-muted">Hover to see the second image, as shoppers will.</p>
      </div>
    </div>
  );
}
