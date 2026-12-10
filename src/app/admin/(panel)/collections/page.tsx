import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { Card, Empty } from "@/components/AdminBits";
import { ImagePathField } from "@/components/ImagePathField";
import { deleteCollectionAction, saveCollectionAction } from "../content-actions";

export const metadata = { title: "Collections" };

export default async function Collections() {
  await requireStaff(["admin"]);
  const cols = await all<{ id: number; slug: string; name: string; blurb: string; image: string; sort: number; n: number }>(
    "SELECT c.*, (SELECT COUNT(*) FROM product_collections pc WHERE pc.collection_id=c.id) AS n FROM collections c ORDER BY sort, id");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">Collections</h1>
      <p className="text-sm text-muted">Curated edits shown at /collections. Departments, categories, new arrivals and bestsellers are automatic.</p>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card title="All collections">
          {!cols.length ? <Empty title="No collections yet" body="Create your first edit on the right." /> : (
            <ul className="divide-y divide-line">
              {cols.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className="w-8 text-xs text-muted">#{c.sort}</span>
                  <span className="min-w-0 flex-1"><Link href={`/admin/collections/${c.id}`} className="font-medium underline">{c.name}</Link><span className="block text-xs text-muted">/collections/{c.slug} · {c.n} products</span></span>
                  <Link href={`/collections/${c.slug}`} target="_blank" className="text-xs underline">View</Link>
                  <form action={deleteCollectionAction}><input type="hidden" name="id" value={c.id} /><button className="text-xs text-rose-800 underline">Delete</button></form>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="New collection">
          <form action={saveCollectionAction} className="space-y-3">
            <div><label className="label" htmlFor="c-name">Name</label><input id="c-name" name="name" required className="field" /></div>
            <div><label className="label" htmlFor="c-blurb">Short description</label><textarea id="c-blurb" name="blurb" rows={2} className="field" /></div>
            <div><label className="label" htmlFor="c-sort">Display order</label><input id="c-sort" name="sort" type="number" defaultValue={cols.length} className="field" /></div>
            <ImagePathField name="image" label="Banner image" />
            <button className="btn btn-dark">Create collection</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
