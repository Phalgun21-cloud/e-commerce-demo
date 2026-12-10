import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { Badge, Card, inr, td, th } from "@/components/AdminBits";

export const metadata = { title: "Products" };

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string }> }) {
  await requireStaff(["admin"]);
  const { q = "", ok } = await searchParams;
  const l = `%${q.replace(/[%_]/g, "")}%`;
  const rows = await all<{ id: number; name: string; price: number; published: number; featured: number; cat: string; stock: number }>(
    `SELECT p.id, p.name, p.price, p.published, p.featured, c.name cat, (SELECT COALESCE(SUM(stock),0) FROM variants v WHERE v.product_id=p.id) stock
     FROM products p JOIN categories c ON c.id=p.category_id WHERE p.archived=0 AND p.name LIKE ? ORDER BY p.id DESC`, l);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl">Products</h1><Link href="/admin/products/new" className="btn btn-dark">Add product</Link></div>
      
      <form className="flex gap-2" method="get"><label htmlFor="q" className="sr-only">Search products</label><input id="q" name="q" defaultValue={q} placeholder="Search products" className="field max-w-sm" /><button className="btn btn-line">Search</button></form>
      <Card><div className="overflow-x-auto"><table className="w-full min-w-[640px]"><thead><tr><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Price</th><th className={th}>Stock</th><th className={th}>Visibility</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((r) => <tr key={r.id}><td className={td}><Link href={`/admin/products/${r.id}`} className="font-medium underline">{r.name}</Link>{r.featured ? <span className="ml-2 text-xs text-muted">Featured</span> : null}</td><td className={td}>{r.cat}</td><td className={td}>{inr(r.price)}</td><td className={td}>{r.stock}</td><td className={td}><Badge v={r.published ? "done" : "cancelled"} /> <span className="text-xs text-muted">{r.published ? "Published" : "Hidden"}</span></td></tr>)}</tbody></table></div></Card>
    </div>
  );
}
