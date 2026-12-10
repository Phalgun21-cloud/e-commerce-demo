import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { all, one } from "@/server/db";
import { releaseExpired, STATUSES, TRANSITIONS, type OrderStatus } from "@/server/orders";
import { updateStatusAction } from "../actions";
import { Badge, Card, Empty, fdt, inr, td, th } from "@/components/AdminBits";

export const metadata = { title: "Orders" };
type SP = Record<string, string | undefined>;

export default async function Orders({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaff();
  await releaseExpired();
  const sp = await searchParams;
  const q = (sp.q || "").trim(), status = sp.status || "", pay = sp.pay || "", method = sp.method || "";
  const page = Math.max(1, Number(sp.page) || 1), size = 15;
  const where: string[] = []; const params: (string | number)[] = [];
  if (q) { where.push("(number LIKE ? OR name LIKE ? OR email LIKE ? OR phone LIKE ?)"); const l = `%${q.replace(/[%_]/g, "")}%`; params.push(l, l, l, l); }
  if ((STATUSES as readonly string[]).includes(status)) { where.push("status=?"); params.push(status); }
  if (pay) { where.push("payment_status=?"); params.push(pay); }
  if (method === "cod" || method === "online") { where.push("payment_method=?"); params.push(method); }
  const w = where.length ? "WHERE " + where.join(" AND ") : "";
  const total = (await one<{ n: number }>(`SELECT COUNT(*) n FROM orders ${w}`, ...params))!.n;
  const rows = await all<{ id: number; number: string; name: string; email: string; total: number; payment_method: string; payment_status: string; status: string; created_at: string }>(
    `SELECT id, number, name, email, total, payment_method, payment_status, status, created_at FROM orders ${w} ORDER BY id DESC LIMIT ? OFFSET ?`, ...params, size, (page - 1) * size);
  const pages = Math.max(1, Math.ceil(total / size));
  const link = (p: number) => { const u = new URLSearchParams(Object.entries({ q, status, pay, method, page: String(p) }).filter(([, v]) => v)); return `/admin/orders?${u}`; };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl">Orders</h1><Link href="/admin/orders/board" className="btn btn-line">Fulfilment board</Link></div>
      <form className="flex flex-wrap items-end gap-3 rounded-md border border-line bg-white p-4" method="get" role="search">
        <div className="min-w-[200px] flex-1"><label className="label" htmlFor="q">Search</label><input id="q" name="q" type="search" defaultValue={q} placeholder="Order no., name, email, phone  ( / )" className="field" /></div>
        <div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={status} className="field"><option value="">All</option>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
        <div><label className="label" htmlFor="pay">Payment</label><select id="pay" name="pay" defaultValue={pay} className="field"><option value="">All</option>{["pending", "paid", "failed", "refunded", "cod_pending", "cod_collected", "void"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></div>
        <div><label className="label" htmlFor="method">Type</label><select id="method" name="method" defaultValue={method} className="field"><option value="">All</option><option value="online">Online</option><option value="cod">COD</option></select></div>
        <button className="btn btn-dark">Filter</button><Link href="/admin/orders" className="btn btn-line">Reset</Link>
      </form>
      <Card>
        <div className="max-h-[70vh] overflow-auto"><table className="w-full min-w-[820px]"><thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#e7e0d6]"><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Date</th><th className={th}>Total</th><th className={th}>Payment</th><th className={th}>Fulfilment</th><th className={th}><span className="sr-only">Quick action</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => <tr key={r.id} className="hover:bg-linen/50"><td className={td}><Link className="font-medium underline" href={`/admin/orders/${r.id}`}>{r.number}</Link></td><td className={td}>{r.name}<span className="block text-xs text-muted">{r.email}</span></td><td className={td}>{fdt(r.created_at)}</td><td className={td}>{inr(r.total)}<span className="block text-xs uppercase text-muted">{r.payment_method}</span></td><td className={td}><Badge v={r.payment_status} /></td><td className={td}><Badge v={r.status} /></td>
              <td className={td}>{(() => { const nx = TRANSITIONS[r.status as OrderStatus].find((t) => t !== "cancelled" && t !== "returned"); return nx ? (
                <form action={updateStatusAction}><input type="hidden" name="orderId" value={r.id} /><input type="hidden" name="to" value={nx} /><input type="hidden" name="back" value={link(page)} />
                  <button className="whitespace-nowrap rounded-sm border border-line px-2 py-1 text-xs capitalize hover:border-ink hover:bg-ink hover:text-white" aria-label={`Mark ${nx}: ${r.number}`}>Mark {nx}</button></form>) : null; })()}</td></tr>)}
            {!rows.length && <tr><td colSpan={7}><Empty title="No orders match" body="Try a different search or clear the filters." action={<Link href="/admin/orders" className="btn btn-line">Clear filters</Link>} /></td></tr>}
          </tbody></table></div>
        <div className="mt-4 flex items-center justify-between text-sm"><span className="text-muted">{total} orders · page {page} of {pages}</span>
          <span className="flex gap-2">{page > 1 && <Link className="btn btn-line" href={link(page - 1)}>Previous</Link>}{page < pages && <Link className="btn btn-line" href={link(page + 1)}>Next</Link>}</span></div>
      </Card>
    </div>
  );
}
