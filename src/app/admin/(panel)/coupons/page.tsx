import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { Badge, Card, fdate, td, th } from "@/components/AdminBits";
import { createCouponAction, toggleCouponAction } from "../actions";

export const metadata = { title: "Coupons" };

export default async function Coupons({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireStaff(["admin"]);
  const { ok, err } = await searchParams;
  const rows = await all<{ id: number; code: string; type: string; value: number; min_order: number; max_discount: number | null; expires_at: string | null; usage_limit: number | null; used: number; active: number }>("SELECT * FROM coupons ORDER BY id DESC");
  const now = new Date().toISOString();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">Coupons</h1>
      
      
      <Card title="Create coupon">
        <form action={createCouponAction} className="grid gap-3 md:grid-cols-4">
          <div><label className="label" htmlFor="code">Code</label><input id="code" name="code" required className="field uppercase" /></div>
          <div><label className="label" htmlFor="type">Type</label><select id="type" name="type" className="field"><option value="percent">Percentage</option><option value="fixed">Fixed amount (₹)</option></select></div>
          <div><label className="label" htmlFor="value">Value</label><input id="value" name="value" type="number" min={1} required className="field" /></div>
          <div><label className="label" htmlFor="min_order">Minimum order (₹)</label><input id="min_order" name="min_order" type="number" min={0} defaultValue={0} className="field" /></div>
          <div><label className="label" htmlFor="max_discount">Max discount (₹)</label><input id="max_discount" name="max_discount" type="number" min={1} className="field" /></div>
          <div><label className="label" htmlFor="expires">Expires on</label><input id="expires" name="expires" type="date" className="field" /></div>
          <div><label className="label" htmlFor="usage_limit">Usage limit</label><input id="usage_limit" name="usage_limit" type="number" min={1} className="field" /></div>
          <div className="flex items-end"><button className="btn btn-dark w-full">Create</button></div>
        </form>
      </Card>
      <Card><div className="overflow-x-auto"><table className="w-full min-w-[720px]"><thead><tr><th className={th}>Code</th><th className={th}>Discount</th><th className={th}>Rules</th><th className={th}>Used</th><th className={th}>Status</th><th className={th}></th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((c) => {
          const expired = c.expires_at && c.expires_at < now; const full = c.usage_limit != null && c.used >= c.usage_limit;
          const state = !c.active ? "cancelled" : expired || full ? "failed" : "done";
          return (<tr key={c.id}><td className={`${td} font-medium`}>{c.code}</td><td className={td}>{c.type === "percent" ? `${c.value}%${c.max_discount ? ` (max ₹${c.max_discount})` : ""}` : `₹${c.value}`}</td>
            <td className={td}>Min ₹{c.min_order}{c.expires_at ? ` · until ${fdate(c.expires_at)}` : ""}</td><td className={td}>{c.used}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</td>
            <td className={td}><Badge v={state} /> <span className="text-xs text-muted">{!c.active ? "Disabled" : expired ? "Expired" : full ? "Used up" : "Active"}</span></td>
            <td className={td}><form action={toggleCouponAction}><input type="hidden" name="id" value={c.id} /><button className="btn btn-line">{c.active ? "Disable" : "Enable"}</button></form></td></tr>);
        })}</tbody></table></div></Card>
    </div>
  );
}
