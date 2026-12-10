// Dependency-free SVG charts rendered from real order data.
import { AreaChartInteractive } from "./ChartsClient";

const COLORS = ["#b5532f", "#3f7f7b", "#c98a2b", "#6a4c93", "#26231f", "#9fae93", "#d9cbb8"];

/** Smooth area chart with a hover/keyboard crosshair tooltip (client). */
export function LineChart({ data, label, format }: { data: { d: string; v: number }[]; label: string; format: (n: number) => string }) {
  const max = Math.max(1, ...data.map((x) => x.v));
  const total = data.reduce((a, x) => a + x.v, 0);
  const labels = data.map((x) => new Date(x.d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }));
  return <AreaChartInteractive values={data.map((x) => x.v)} labels={labels} formatted={data.map((x) => format(x.v))} max={format(max)} label={`${label}: total ${format(total)}, peak ${format(max)}`} />;
}

/** Tiny trend line for KPI cards. */
export function Sparkline({ values, className = "" }: { values: number[]; className?: string }) {
  const W = 100, H = 28, max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${((i / Math.max(1, values.length - 1)) * W).toFixed(1)},${(H - 2 - (v / max) * (H - 4)).toFixed(1)}`);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`h-7 w-full ${className}`} aria-hidden="true">
      <polyline points={`0,${H} ${pts.join(" ")} ${W},${H}`} fill="currentColor" opacity=".08" />
      <polyline points={pts.join(" ")} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/** Donut with a legend that carries the numbers (never colour alone). */
export function Donut({ data, format }: { data: { name: string; v: number }[]; format: (n: number) => string }) {
  const total = data.reduce((a, d) => a + d.v, 0);
  if (!total) return <p className="text-sm text-muted">No sales in this period.</p>;
  const R = 42, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label={`Revenue by category: ${data.map((d) => `${d.name} ${Math.round((d.v / total) * 100)}%`).join(", ")}`}>
        <circle cx="60" cy="60" r={R} fill="none" stroke="#f1ede6" strokeWidth="16" />
        {data.map((d, i) => {
          const len = (d.v / total) * C;
          const el = <circle key={d.name} cx="60" cy="60" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="16" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-acc} className="donut-seg" style={{ animationDelay: `${i * 80}ms` }} />;
          acc += len;
          return el;
        })}
      </svg>
      <ul className="w-full space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true" />
            <span className="flex-1 truncate">{d.name}</span><span className="tabular-nums text-muted">{Math.round((d.v / total) * 100)}%</span><span className="w-20 text-right tabular-nums">{format(d.v)}</span></li>
        ))}
      </ul>
    </div>
  );
}

export function BarList({ data, format }: { data: { name: string; v: number }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.v));
  if (!data.length) return <p className="text-sm text-muted">No data in this period.</p>;
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={d.name}>
          <div className="flex justify-between text-sm"><span className="truncate pr-3">{d.name}</span><span className="tabular-nums text-muted">{format(d.v)}</span></div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-linen"><div className="bar-grow h-2 origin-left rounded-full bg-ink" style={{ width: `${(d.v / max) * 100}%`, animationDelay: `${i * 70}ms` }} /></div>
        </li>
      ))}
    </ul>
  );
}
