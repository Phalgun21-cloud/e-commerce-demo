import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/server/auth";
import { all, one } from "@/server/db";
import { categories, collections } from "@/server/catalog";
import { parseImages } from "@/server/images";
import { ProductForm, type PF } from "../../ProductForm";
import { archiveProductAction } from "../../actions";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireStaff(["admin"]);
  const id = Number((await params).id);
  const p = await one<Omit<PF, "images" | "specs"> & { id: number; specs: string; slug: string; images: string }>("SELECT * FROM products WHERE id=? AND archived=0", id);
  if (!p) notFound();
  const sp = await searchParams;
  const pf: PF = {
    ...p, specs: JSON.parse(p.specs || "[]"), images: parseImages(p.images),
    collectionIds: (await all<{ collection_id: number }>("SELECT collection_id FROM product_collections WHERE product_id=?", id)).map((r) => r.collection_id),
    variants: await all("SELECT id, sku, label, colour, stock, low_stock FROM variants WHERE product_id=? ORDER BY id", id),
  };
  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><Link href="/admin/products" className="text-sm text-muted underline">← Products</Link><h1 className="text-2xl">{p.id ? (pf as { name?: string }).name : ""}</h1></div>
        <Link href={`/products/${p.slug}`} className="btn btn-line" target="_blank">View in store</Link></div>
      
      
      <ProductForm p={pf} cats={await categories()} cols={await collections()} />
      <form action={archiveProductAction} className="border border-rose-200 bg-white p-5"><input type="hidden" name="id" value={id} /><h2 className="text-sm">Delete product</h2><p className="mt-1 text-sm text-muted">The product is archived and hidden from the store. Past orders keep their details.</p><button className="btn mt-3 border border-rose-300 text-rose-800 hover:bg-rose-50">Archive product</button></form>
    </div>
  );
}
