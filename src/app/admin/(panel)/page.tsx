import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { overview } from "@/server/stats";
import { BarList, Donut, LineChart } from "@/components/Charts";
import { Badge, Card, Empty, Stat, fdate, inr, td, th } from "@/components/AdminBits";

export const metadata = { title: "Overview" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const u = await requireStaff();
  const days = [7, 30, 90].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const o = await overview(days);
  const admin = u.role === "admin";
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl">Overview</h1><p className="text-sm text-muted">Live from your order data. Trends compare with the previous {days} days. Revenue excludes cancelled and returned orders.</p></div>
        <div className="flex rounded-md border border-line bg-white p-0.5 text-sm">{[7, 30, 90].map((d) => <Link key={d} href={`/admin?days=${d}`} aria-current={d === days ? "true" : undefined} className={`rounded-sm px-3 py-1.5 ${d === days ? "bg-night text-white" : "hover:bg-linen"}`}>{d} days</Link>)}</div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {admin && <Stat label="Revenue" value={inr(o.revenue)} now={o.revenue} prev={o.prev.revenue} spark={o.series.map((x) => x.revenue)} />}
        <Stat label="Orders" value={String(o.orders)} now={o.orders} prev={o.prev.orders} spark={o.series.map((x) => x.orders)} />
        <Stat label="To fulfil" value={String(o.toFulfil)} hint="Pending to packed" />
        <Stat label="Delivered" value={String(o.delivered)} now={o.delivered} prev={o.prev.delivered} />
        {admin && <Stat label="Average order value" value={inr(o.aov)} now={o.aov} prev={o.prev.aov} />}
        {admin && <Stat label="Customers" value={String(o.customers)} />}
        <Stat label="Low-stock variants" value={String(o.lowStock.length)} />
        <Stat label="COD vs online" value={`${o.cod} / ${o.online}`} />
      </div>
      {admin && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Revenue"><LineChart label="Daily revenue" data={o.series.map((s) => ({ d: s.d, v: s.revenue }))} format={inr} /></Card>
          <Card title="Orders per day"><LineChart label="Daily orders" data={o.series.map((s) => ({ d: s.d, v: s.orders }))} format={(n) => String(n)} /></Card>
          <Card title="Best-selling products (units)"><BarList data={o.top.map((t) => ({ name: t.name, v: t.qty }))} format={(n) => String(n)} /></Card>
          <Card title="Revenue by category"><Donut data={o.cats.map((c) => ({ name: c.name, v: c.revenue }))} format={inr} /></Card>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Recent orders" action={<Link href="/admin/orders" className="text-xs underline">All orders</Link>}>
          <div className="overflow-x-auto"><table className="w-full"><thead><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Total</th><th className={th}>Status</th></tr></thead>
            <tbody className="divide-y divide-line">{o.recent.map((r) => <tr key={r.id}><td className={td}><Link className="underline" href={`/admin/orders/${r.id}`}>{r.number}</Link><span className="block text-xs text-muted">{fdate(r.created_at)}</span></td><td className={td}>{r.name}</td><td className={td}>{inr(r.total)}</td><td className={td}><Badge v={r.status} /></td></tr>)}</tbody></table></div>
        </Card>
        <div className="space-y-4">
          <Card title="Low-stock alerts" action={<Link href="/admin/inventory" className="text-xs underline">Inventory</Link>}>
            {o.lowStock.length === 0 ? <Empty title="Everything is well stocked" body="Variants at or below their low-stock level will appear here." /> : <ul className="divide-y divide-line text-sm">{o.lowStock.map((v) => <li key={v.id} className="flex justify-between py-2"><span className="truncate pr-2">{v.name} <span className="text-muted">· {v.label}</span></span><span className={v.stock === 0 ? "font-medium text-rose-700" : "text-amber-700"}>{v.stock} left</span></li>)}</ul>}
          </Card>
          {admin && <Card title="Recent customers"><ul className="divide-y divide-line text-sm">{o.recentCustomers.map((c) => <li key={c.id} className="py-2"><p>{c.name}</p><p className="text-xs text-muted">{c.email}</p></li>)}</ul></Card>}
          <Card title="Quick actions"><div className="flex flex-wrap gap-2"><Link href="/admin/orders?status=pending" className="btn btn-line">Pending orders</Link>{admin && <Link href="/admin/products/new" className="btn btn-dark">Add product</Link>}{admin && <Link href="/admin/coupons" className="btn btn-line">New coupon</Link>}</div></Card>
        </div>
      </div>
    </div>
  );
}
