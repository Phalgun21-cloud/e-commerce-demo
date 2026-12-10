"use client";
import Image from "next/image";
import { useState } from "react";

/** Single image picker for admin forms: upload (validated server-side) or keep the current path. */
export function ImagePathField({ name, initial = "", label = "Image" }: { name: string; initial?: string; label?: string }) {
  const [src, setSrc] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div>
      <p className="label">{label}</p>
      <input type="hidden" name={name} value={src} />
      <div className="flex items-center gap-3">
        <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-linen">{src && <Image src={src} alt="" fill sizes="64px" className="object-cover" />}</div>
        <label className="btn btn-line cursor-pointer">{busy ? "Uploading…" : src ? "Replace image" : "Upload image"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Upload ${label.toLowerCase()}`} onChange={async (e) => {
            const file = e.target.files?.[0]; if (!file) return;
            setBusy(true); setErr("");
            const fd = new FormData(); fd.append("file", file);
            const r = await fetch("/api/admin/upload", { method: "POST", body: fd }); const j = await r.json();
            setBusy(false); if (r.ok) setSrc(j.src); else setErr(j.error || "Upload failed.");
          }} />
        </label>
        {src && <button type="button" onClick={() => setSrc("")} className="text-xs underline">Remove</button>}
      </div>
      {err && <p role="alert" className="mt-1 text-xs text-rose-800">{err}</p>}
    </div>
  );
}
