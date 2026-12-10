import { Sparkline } from "./Charts";
export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const fdate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const fdt = (s: string) => new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

const TONE: Record<string, string> = {
  delivered: "bg-emerald-50 text-emerald-800", paid: "bg-emerald-50 text-emerald-800", cod_collected: "bg-emerald-50 text-emerald-800",
  pending: "bg-amber-50 text-amber-800", cod_pending: "bg-amber-50 text-amber-800", confirmed: "bg-sky-50 text-sky-800", processing: "bg-sky-50 text-sky-800",
  packed: "bg-indigo-50 text-indigo-800", shipped: "bg-indigo-50 text-indigo-800", cancelled: "bg-stone-100 text-stone-600", returned: "bg-rose-50 text-rose-800",
  failed: "bg-rose-50 text-rose-800", refunded: "bg-stone-100 text-stone-700", void: "bg-stone-100 text-stone-600", new: "bg-amber-50 text-amber-800", done: "bg-emerald-50 text-emerald-800",
};
export function Badge({ v }: { v: string }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${TONE[v] || "bg-stone-100 text-stone-700"}`}>{v.replace("_", " ")}</span>;
}
export function Card({ title, children, action, className = "" }: { title?: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-md border border-line bg-white p-5 ${className}`}>
      {(title || action) && <div className="mb-4 flex items-center justify-between"><h2 className="text-sm">{title}</h2>{action}</div>}
      {children}
    </section>
  );
}
/** KPI card. `now`/`prev` give a trend vs the previous period (arrow + text, not colour alone); `spark` draws a tiny trend line. */
export function Stat({ label, value, hint, now, prev, spark }: { label: string; value: string; hint?: string; now?: number; prev?: number; spark?: number[] }) {
  let trend: React.ReactNode = null;
  if (now !== undefined && prev !== undefined) {
    const pct = prev === 0 ? (now > 0 ? 100 : 0) : Math.round(((now - prev) / prev) * 100);
    const up = pct > 0, flat = pct === 0;
    trend = (
      <span className={`inline-flex items-center gap-0.5 rounded-sm px-1.5 py-0.5 text-[11px] font-medium ${flat ? "bg-stone-100 text-stone-600" : up ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
        <span aria-hidden="true">{flat ? "→" : up ? "↑" : "↓"}</span>{flat ? "No change" : `${Math.abs(pct)}% ${up ? "up" : "down"}`}<span className="sr-only"> vs previous period</span>
      </span>
    );
  }
  return (
    <div className="rounded-md border border-line bg-white p-4 shadow-[0_1px_2px_rgb(38_35_31/0.04)] transition hover:shadow-card">
      <div className="flex items-start justify-between gap-2"><p className="text-xs text-muted">{label}</p>{trend}</div>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      {spark && spark.length > 1 && <Sparkline values={spark} className="mt-2 text-accent" />}
    </div>
  );
}
export function Empty({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <svg viewBox="0 0 120 80" className="h-20 w-28 text-clay" aria-hidden="true"><rect x="18" y="14" width="64" height="50" rx="3" fill="currentColor" opacity=".55" /><rect x="34" y="22" width="64" height="50" rx="3" fill="#fff" stroke="currentColor" strokeWidth="2" /><path d="M44 58c10-14 18-4 26-12s12-6 18-4" fill="none" stroke="#b5532f" strokeWidth="3" strokeLinecap="round" /><circle cx="82" cy="34" r="5" fill="#3f7f7b" opacity=".7" /></svg>
      <p className="mt-3 font-medium">{title}</p>{body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}{action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export const th = "px-3 py-2 text-left text-xs font-medium text-muted";
export const td = "px-3 py-2.5 text-sm";
