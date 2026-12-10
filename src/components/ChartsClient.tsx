"use client";
import { useId, useState } from "react";

/** Monotone-ish smooth path through points (cardinal spline, tension 0.5). */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return pts.map(([x, y]) => `M${x} ${y}`).join("");
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${Math.max(4, c1[1]).toFixed(1)} ${c2[0].toFixed(1)} ${Math.max(4, c2[1]).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Area chart with a crosshair tooltip (date + value). Arrow keys move the crosshair when focused. */
export function AreaChartInteractive({ values, labels, formatted, max, label }: { values: number[]; labels: string[]; formatted: string[]; max: string; label: string }) {
  const W = 600, H = 190, P = 10;
  const top = Math.max(1, ...values);
  const id = useId();
  const [i, setI] = useState<number | null>(null);
  const pts = values.map((v, k) => [P + (k * (W - 2 * P)) / Math.max(1, values.length - 1), H - P - (v / top) * (H - 2 * P - 10)] as [number, number]);
  const line = smooth(pts);
  const at = i !== null ? pts[i] : null;
  const pick = (clientX: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * W;
    setI(Math.max(0, Math.min(values.length - 1, Math.round(((x - P) / (W - 2 * P)) * (values.length - 1)))));
  };
  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-accent" role="img" aria-label={label} tabIndex={0}
        onMouseMove={(e) => pick(e.clientX, e.currentTarget)} onMouseLeave={() => setI(null)} onTouchMove={(e) => pick(e.touches[0].clientX, e.currentTarget)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") setI((v) => Math.min(values.length - 1, (v ?? -1) + 1)); if (e.key === "ArrowLeft") setI((v) => Math.max(0, (v ?? values.length) - 1)); if (e.key === "Escape") setI(null); }}
        onBlur={() => setI(null)}>
        <defs><linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#b5532f" stopOpacity=".22" /><stop offset="1" stopColor="#b5532f" stopOpacity="0" /></linearGradient></defs>
        {[0, 0.5, 1].map((g) => <line key={g} x1={P} x2={W - P} y1={P + 10 + g * (H - 2 * P - 10)} y2={P + 10 + g * (H - 2 * P - 10)} stroke="#e7e0d6" strokeDasharray="3 4" />)}
        <path d={`${line} L${W - P} ${H - P} L${P} ${H - P} Z`} fill={`url(#g${id})`} />
        <path d={line} fill="none" stroke="#b5532f" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" className="chart-draw" />
        {at && <>
          <line x1={at[0]} x2={at[0]} y1={P} y2={H - P} stroke="#26231f" strokeOpacity=".35" strokeDasharray="2 3" />
          <circle cx={at[0]} cy={at[1]} r="5" fill="#fff" stroke="#b5532f" strokeWidth="2.5" />
        </>}
        <text x={P} y={H + 16} fontSize="11" fill="#6b655c">{labels[0]}</text>
        <text x={W - P} y={H + 16} fontSize="11" fill="#6b655c" textAnchor="end">{labels[labels.length - 1]}</text>
        <text x={W - P} y={P + 6} fontSize="11" fill="#6b655c" textAnchor="end">{max}</text>
      </svg>
      {at && i !== null && (
        <div role="status" className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-sm bg-ink px-2.5 py-1.5 text-xs text-white shadow-float" style={{ left: `${Math.min(88, Math.max(12, (at[0] / W) * 100))}%` }}>
          <span className="block text-white/70">{labels[i]}</span><span className="font-semibold tabular-nums">{formatted[i]}</span>
        </div>
      )}
    </figure>
  );
}
