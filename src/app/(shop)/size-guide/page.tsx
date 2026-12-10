import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/server/settings";
import { waLink } from "@/lib/wa";

export const metadata: Metadata = { title: "Size Guide", description: "Measurement charts for oversized tees, dresses, tops and bottom wear, plus custom sizing.", alternates: { canonical: "/size-guide" } };

// Body measurements in inches. Demo charts: confirm against the boutique's patterns before launch.
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const CHARTS: { id: string; title: string; note: string; cols: string[]; rows: (string | number)[][] }[] = [
  { id: "tees", title: "Oversized tees & hoodies (unisex)", note: "Measured flat across the garment. Oversized styles are meant to be roomy; size down for a closer fit.", cols: ["Size", "Chest", "Length", "Shoulder", "Sleeve"],
    rows: [[42, 27, 20, 8.5], [44, 28, 21, 9], [46, 29, 22, 9.5], [48, 30, 23, 10], [50, 31, 24, 10.5], [52, 32, 25, 11]] },
  { id: "dresses", title: "Western dresses", note: "Length is measured from the shoulder to the hem.", cols: ["Size", "Bust", "Waist", "Hip", "Shoulder", "Length (midi)"],
    rows: [[32, 25, 35, 13.5, 46], [34, 27, 37, 14, 46.5], [36, 29, 39, 14.5, 47], [38, 31, 41, 15, 47.5], [40, 33, 43, 15.5, 48], [42, 35, 45, 16, 48.5]] },
  { id: "tops", title: "Tops & shirts", note: "Relaxed and cropped styles are cut with extra ease; check the product's fit notes.", cols: ["Size", "Bust", "Waist", "Shoulder", "Length"],
    rows: [[32, 27, 13.5, 24], [34, 29, 14, 24.5], [36, 31, 14.5, 25], [38, 33, 15, 25.5], [40, 35, 15.5, 26], [42, 37, 16, 26.5]] },
  { id: "bottoms", title: "Bottom wear (trousers, skirts, palazzos)", note: "Inseam applies to trousers; skirt length is from waist to hem.", cols: ["Size", "Waist", "Hip", "Inseam", "Skirt length (midi)"],
    rows: [[25, 35, 29, 30], [27, 37, 29, 30], [29, 39, 29.5, 31], [31, 41, 29.5, 31], [33, 43, 30, 32], [35, 45, 30, 32]] },
];

export default async function SizeGuide() {
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8">
      <p className="eyebrow text-accent-dark">Fit &amp; sizing</p>
      <h1 className="t-section mt-2">Size Guide</h1>
      <p className="mt-4 max-w-2xl text-muted">All measurements are body measurements in inches. If you are between sizes, choose the larger size for structured styles and the smaller for relaxed fits. Sarees are free size. Demo charts: final measurements will be confirmed by Checkout Clothing Store.</p>
      <nav aria-label="Charts" className="mt-6 flex flex-wrap gap-2">{CHARTS.map((c) => <a key={c.id} href={`#${c.id}`} className="border border-line px-3 py-2 text-xs uppercase tracking-[0.14em] hover:border-ink">{c.title.split(" (")[0]}</a>)}</nav>
      {CHARTS.map((c) => (
        <section key={c.id} id={c.id} className="mt-12 scroll-mt-28">
          <h2 className="font-display text-3xl">{c.title}</h2>
          <p className="mt-1 text-sm text-muted">{c.note}</p>
          <div className="mt-4 overflow-x-auto border border-line bg-white" tabIndex={0} role="region" aria-label={`${c.title} size chart`}>
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-linen/70"><tr>{c.cols.map((h) => <th key={h} scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-[0.12em]">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">{c.rows.map((r, i) => <tr key={i}><th scope="row" className="px-4 py-3 font-medium">{SIZES[i]}</th>{r.map((v, j) => <td key={j} className="px-4 py-3 tabular-nums">{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>
      ))}
      <section className="mt-14 bg-[#f1e9de] p-8">
        <h2 className="font-display text-3xl">How to measure</h2>
        <ul className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <li><strong className="font-medium">Bust:</strong> around the fullest part, keeping the tape level.</li>
          <li><strong className="font-medium">Waist:</strong> around the natural waistline, the narrowest part.</li>
          <li><strong className="font-medium">Hip:</strong> around the fullest part of the hips.</li>
          <li><strong className="font-medium">Shoulder:</strong> from one shoulder tip to the other across the back.</li>
        </ul>
      </section>
    </div>
  );
}
