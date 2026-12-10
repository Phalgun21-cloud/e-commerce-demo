import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/server/auth";
import { all, one } from "@/server/db";
import { Card } from "@/components/AdminBits";
import { ImagePathField } from "@/components/ImagePathField";
import { assignCollectionAction, saveCollectionAction } from "../../content-actions";

export const metadata = { title: "Edit collection" };

export default async function EditCollection({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff(["admin"]);
  const id = Number((await params).id);
  const c = await one<{ id: number; slug: string; name: string; blurb: string; image: string; sort: number }>("SELECT * FROM collections WHERE id=?", id);
  if (!c) notFound();
  const products = await all<{ id: number; name: string; department: string; inCol: number }>(
    "SELECT p.id, p.name, p.department, EXISTS(SELECT 1 FROM product_collections pc WHERE pc.product_id=p.id AND pc.collection_id=?) AS inCol FROM products p WHERE p.archived=0 ORDER BY p.department, p.name", id);
  return (
    <div className="max-w-5xl space-y-4">
      <div><Link href="/admin/collections" className="text-sm text-muted underline">← Collections</Link><h1 className="text-2xl">{c.name}</h1><p className="text-sm text-muted">/collections/{c.slug}</p></div>
      <Card title="Details">
        <form action={saveCollectionAction} className="grid gap-3 md:grid-cols-2">
          <input type="hidden" name="id" value={c.id} />
          <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" defaultValue={c.name} required className="field" /></div>
          <div><label className="label" htmlFor="sort">Display order</label><input id="sort" name="sort" type="number" defaultValue={c.sort} className="field" /></div>
          <div className="md:col-span-2"><label className="label" htmlFor="blurb">Short description</label><textarea id="blurb" name="blurb" rows={2} defaultValue={c.blurb} className="field" /></div>
          <ImagePathField name="image" initial={c.image} label="Banner image" />
          <div className="flex items-end"><button className="btn btn-dark">Save details</button></div>
        </form>
      </Card>
      <Card title={`Products in this collection (${products.filter((p) => p.inCol).length})`}>
        <form action={assignCollectionAction}>
          <input type="hidden" name="id" value={c.id} />
          <div className="grid max-h-[480px] gap-x-6 overflow-y-auto sm:grid-cols-2">
            {products.map((p) => <label key={p.id} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name="products" value={p.id} defaultChecked={!!p.inCol} /> {p.name} <span className="text-xs text-muted">· {p.department}</span></label>)}
          </div>
          <button className="btn btn-dark mt-4">Save products</button>
        </form>
      </Card>
    </div>
  );
}
