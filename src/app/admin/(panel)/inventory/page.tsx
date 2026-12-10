import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { Card, fdt, td, th } from "@/components/AdminBits";
import { adjustStockAction } from "../actions";

export const metadata = { title: "Inventory" };

export default async function Inventory({ searchParams }: { searchParams: Promise<{ q?: string; low?: string; ok?: string; err?: string }> }) {
  await requireStaff();
  const { q = "", low, ok, err } = await searchParams;
  const l = `%${q.replace(/[%_]/g, "")}%`;
  const rows = await all<{ id: number; sku: string; name: string; label: string; stock: number; low_stock: number }>(
    `SELECT v.id, v.sku, p.name, v.label, v.stock, v.low_stock FROM variants v JOIN products p ON p.id=v.product_id
     WHERE p.archived=0 AND (p.name LIKE ? OR v.sku LIKE ?) ${low ? "AND v.stock<=v.low_stock" : ""} ORDER BY (v.stock<=v.low_stock) DESC, p.name, v.id LIMIT 80`, l, l);
  const tx = await all<{ at: string; sku: string; name: string; delta: number; reason: string; ref: string | null; actor: string }>(
    `SELECT t.at, v.sku, p.name, t.delta, t.reason, t.ref, t.actor FROM inventory_tx t JOIN variants v ON v.id=t.variant_id JOIN products p ON p.id=v.product_id ORDER BY t.id DESC LIMIT 20`);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">Inventory</h1>
      
      
      <form className="flex flex-wrap items-center gap-2" method="get"><label htmlFor="q" className="sr-only">Search</label><input id="q" name="q" defaultValue={q} placeholder="Product or SKU" className="field max-w-xs" /><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="low" value="1" defaultChecked={!!low} /> Low stock only</label><button className="btn btn-line">Filter</button></form>
      <Card><div className="overflow-x-auto"><table className="w-full min-w-[720px]"><thead><tr><th className={th}>Product</th><th className={th}>SKU</th><th className={th}>Available</th><th className={th}>Adjust stock</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((r) => (
          <tr key={r.id}><td className={td}>{r.name}<span className="block text-xs text-muted">{r.label}</span></td><td className={td}>{r.sku}</td>
            <td className={td}><span className={r.stock === 0 ? "font-semibold text-rose-700" : r.stock <= r.low_stock ? "font-semibold text-amber-700" : ""}>{r.stock}</span>{r.stock <= r.low_stock && <span className="ml-2 text-xs text-muted">{r.stock === 0 ? "Out" : "Low"}</span>}</td>
            <td className={td}><form action={adjustStockAction} className="flex items-center gap-2"><input type="hidden" name="variantId" value={r.id} /><input type="hidden" name="q" value={q} />
              <input name="delta" type="number" required placeholder="+10 / -2" aria-label={`Change for ${r.sku}`} className="field w-24" /><input name="reason" placeholder="Reason" aria-label={`Reason for ${r.sku}`} className="field w-40" /><button className="btn btn-line">Apply</button></form></td></tr>))}
          {!rows.length && <tr><td colSpan={4} className="px-3 py-8 text-center text-sm text-muted">Nothing found.</td></tr>}</tbody></table></div></Card>
      <Card title="Recent stock movements"><div className="overflow-x-auto"><table className="w-full min-w-[640px]"><thead><tr><th className={th}>When</th><th className={th}>Item</th><th className={th}>Change</th><th className={th}>Reason</th><th className={th}>By</th></tr></thead>
        <tbody className="divide-y divide-line">{tx.map((t, i) => <tr key={i}><td className={td}>{fdt(t.at)}</td><td className={td}>{t.name}<span className="block text-xs text-muted">{t.sku}</span></td><td className={`${td} tabular-nums ${t.delta < 0 ? "text-rose-700" : ""}`}>{t.delta > 0 ? "+" : ""}{t.delta}</td><td className={td}>{t.reason.replace(/_/g, " ")}{t.ref ? ` · ${t.ref}` : ""}</td><td className={td}>{t.actor}</td></tr>)}</tbody></table></div></Card>
      <p className="text-sm text-muted"><Link href="/admin/products" className="underline">Edit variants and SKUs</Link> from a product page.</p>
    </div>
  );
}
