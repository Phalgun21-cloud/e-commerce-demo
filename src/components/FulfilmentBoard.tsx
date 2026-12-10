"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, GripVertical } from "lucide-react";
import { moveOrderAction } from "@/app/admin/(panel)/actions";

export interface BoardOrder { id: number; number: string; name: string; total: number; status: string; payment_method: string; payment_status: string; created_at: string; items: number }
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const TONE: Record<string, string> = { pending: "bg-amber-400", confirmed: "bg-sky-500", processing: "bg-sky-700", packed: "bg-indigo-500", shipped: "bg-indigo-800" };

/**
 * Kanban for fulfilment. Drag-and-drop only accepts columns that are valid next statuses (TRANSITIONS from the server);
 * every card also has a keyboard/touch-friendly "Move to …" button. The server re-validates every move.
 */
export function FulfilmentBoard({ initial, columns, allowed }: { initial: BoardOrder[]; columns: string[]; allowed: Record<string, string[]> }) {
  const [orders, setOrders] = useState(initial);
  const [drag, setDrag] = useState<BoardOrder | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [, start] = useTransition();

  const move = (o: BoardOrder, to: string) => {
    if (!allowed[o.status]?.includes(to)) { setMsg({ ok: false, text: `${o.number} cannot move from ${o.status} to ${to}.` }); return; }
    const from = o.status;
    setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, status: to } : x)));
    start(async () => {
      const r = await moveOrderAction(o.id, to);
      if (r.ok) setMsg({ ok: true, text: `${o.number} moved to ${to}.` });
      else { setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, status: from } : x))); setMsg({ ok: false, text: r.error }); }
    });
  };

  return (
    <>
      <p role="status" aria-live="polite" className={`min-h-6 text-sm ${msg?.ok === false ? "text-rose-800" : "text-emerald-800"}`}>{msg?.text}</p>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-5 lg:overflow-visible">
        {columns.map((c) => {
          const list = orders.filter((o) => o.status === c);
          const valid = drag ? allowed[drag.status]?.includes(c) : false;
          return (
            <section key={c} aria-label={`${c} column, ${list.length} orders`} data-column={c}
              onDragOver={(e) => { if (valid) { e.preventDefault(); setOver(c); } }} onDragLeave={() => setOver((v) => (v === c ? null : v))}
              onDrop={(e) => { e.preventDefault(); setOver(null); if (drag) move(drag, c); setDrag(null); }}
              className={`flex w-72 shrink-0 snap-start flex-col rounded-md border bg-white/60 p-2 transition lg:w-auto ${drag && valid ? "border-dashed border-emerald-400 bg-emerald-50/40" : drag && drag.status !== c ? "border-line opacity-60" : "border-line"} ${over === c ? "ring-2 ring-emerald-400" : ""}`}>
              <h2 className="flex items-center gap-2 px-2 py-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <span className={`h-2 w-2 rounded-full ${TONE[c]}`} aria-hidden="true" />{c}<span className="ml-auto rounded-full bg-linen px-2 py-0.5 text-[11px] text-ink">{list.length}</span>
              </h2>
              <ul className="flex min-h-24 flex-col gap-2">
                {list.map((o) => {
                  const next = allowed[o.status] || [];
                  return (
                    <li key={o.id} draggable onDragStart={(e) => { setDrag(o); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(o.id)); }} onDragEnd={() => { setDrag(null); setOver(null); }}
                      className={`group rounded-sm border border-line bg-white p-3 shadow-[0_1px_2px_rgb(38_35_31/0.05)] transition hover:shadow-card ${drag?.id === o.id ? "opacity-40" : ""}`} data-order={o.number}>
                      <div className="flex items-start gap-2">
                        <GripVertical size={14} className="mt-0.5 shrink-0 cursor-grab text-muted" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <Link href={`/admin/orders/${o.id}`} className="text-sm font-medium underline-offset-2 hover:underline">{o.number}</Link>
                          <p className="truncate text-xs text-muted">{o.name} · {o.items} item{o.items === 1 ? "" : "s"}</p>
                          <p className="mt-1 flex items-center justify-between text-xs"><span className="font-medium tabular-nums">{inr(o.total)}</span><span className="uppercase text-muted">{o.payment_method === "cod" ? "COD" : o.payment_status}</span></p>
                        </div>
                      </div>
                      {next.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {next.map((t) => <button key={t} onClick={() => move(o, t)} className="flex min-h-8 items-center gap-1 rounded-sm border border-line px-2 text-xs capitalize hover:border-ink hover:bg-ink hover:text-white" aria-label={`Move to ${t}: ${o.number}`}>Move to {t} <ArrowRight size={12} /></button>)}
                        </div>
                      )}
                    </li>
                  );
                })}
                {!list.length && <li className="rounded-sm border border-dashed border-line px-3 py-6 text-center text-xs text-muted">No orders</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
