import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { Card, fdate, inr, td, th } from "@/components/AdminBits";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireStaff(["admin"]);
  const { q = "" } = await searchParams;
  const l = `%${q.replace(/[%_]/g, "")}%`;
  const rows = await all<{ id: number; name: string; email: string; phone: string | null; created_at: string; orders: number; spent: number }>(
    `SELECT u.id, u.name, u.email, u.phone, u.created_at,
       (SELECT COUNT(*) FROM orders o WHERE o.user_id=u.id) orders,
       (SELECT COALESCE(SUM(total),0) FROM orders o WHERE o.user_id=u.id AND o.status NOT IN ('cancelled','returned')) spent
     FROM users u WHERE u.role='customer' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?) ORDER BY u.id DESC LIMIT 100`, l, l, l);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">Customers</h1>
      <form className="flex gap-2" method="get"><label htmlFor="q" className="sr-only">Search customers</label><input id="q" name="q" defaultValue={q} placeholder="Name, email or phone" className="field max-w-sm" /><button className="btn btn-line">Search</button></form>
      <Card><div className="overflow-x-auto"><table className="w-full min-w-[640px]"><thead><tr><th className={th}>Customer</th><th className={th}>Contact</th><th className={th}>Registered</th><th className={th}>Orders</th><th className={th}>Total spent</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((r) => <tr key={r.id}><td className={`${td} font-medium`}>{r.name}</td><td className={td}>{r.email}<span className="block text-xs text-muted">{r.phone}</span></td><td className={td}>{fdate(r.created_at)}</td><td className={td}>{r.orders > 0 ? <Link className="underline" href={`/admin/orders?q=${encodeURIComponent(r.email)}`}>{r.orders}</Link> : 0}</td><td className={td}>{inr(r.spent)}</td></tr>)}
          {!rows.length && <tr><td colSpan={5} className="px-3 py-8 text-center text-sm text-muted">No customers found.</td></tr>}</tbody></table></div></Card>
    </div>
  );
}
