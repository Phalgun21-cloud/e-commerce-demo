import { saveProductAction } from "./actions";
import { Card } from "@/components/AdminBits";
import { ImageUploader, type UImg } from "@/components/ImageUploader";
import { OCCASIONS, STYLES } from "@/server/catalog";

export interface PF {
  id?: number; name?: string; description?: string; category_id?: number; price?: number; compare_price?: number | null; gst_rate?: number;
  featured?: number; published?: number; art_kind?: string; art_hue?: number; specs?: [string, string][]; images?: UImg[];
  department?: string; occasions?: string; style?: string; custom_stitching?: number;
  collectionIds?: number[]; variants?: { id: number; sku: string; label: string; colour: string; stock: number; low_stock: number }[];
}

export function ProductForm({ p, cats, cols }: { p: PF; cats: { id: number; name: string }[]; cols: { id: number; name: string }[] }) {
  return (
    <form action={saveProductAction} className="space-y-4">
      {p.id ? <input type="hidden" name="id" value={p.id} /> : null}
      <Card title="Basics">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><label className="label" htmlFor="name">Name</label><input id="name" name="name" required defaultValue={p.name} className="field" /></div>
          <div className="md:col-span-2"><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" rows={4} defaultValue={p.description} className="field" /></div>
          <div><label className="label" htmlFor="category_id">Category</label><select id="category_id" name="category_id" defaultValue={p.category_id} className="field">{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="label" htmlFor="gst_rate">GST rate (%)</label><select id="gst_rate" name="gst_rate" defaultValue={p.gst_rate ?? 18} className="field">{[0, 5, 12, 18, 28].map((g) => <option key={g}>{g}</option>)}</select></div>
          <div><label className="label" htmlFor="price">Price (₹, GST inclusive)</label><input id="price" name="price" type="number" min={1} required defaultValue={p.price} className="field" /></div>
          <div><label className="label" htmlFor="compare_price">Compare-at price (₹, optional)</label><input id="compare_price" name="compare_price" type="number" min={1} defaultValue={p.compare_price ?? ""} className="field" /></div>
          <div className="md:col-span-2"><label className="label" htmlFor="specs">Specifications (one per line, Key: Value)</label><textarea id="specs" name="specs" rows={3} defaultValue={(p.specs || []).map(([k, v]) => `${k}: ${v}`).join("\n")} className="field" /></div>
        </div>
      </Card>
      <Card title="Department, occasion and style">
        <div className="grid gap-4 md:grid-cols-3">
          <div><label className="label" htmlFor="department">Department</label><select id="department" name="department" defaultValue={p.department ?? "ethnic"} className="field"><option value="ethnic">Ethnic wear</option><option value="western">Western wear</option></select></div>
          <div><label className="label" htmlFor="style">Style</label><select id="style" name="style" defaultValue={p.style ?? ""} className="field"><option value="">Not set</option>{STYLES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="custom_stitching" defaultChecked={!!p.custom_stitching} /> Custom stitching available</label>
        </div>
        <fieldset className="mt-4"><legend className="label">Occasions</legend><div className="flex flex-wrap gap-4 text-sm">{OCCASIONS.map((o) => <label key={o} className="flex items-center gap-2"><input type="checkbox" name="occasions" value={o} defaultChecked={(p.occasions ?? "").split(",").includes(o)} /> {o}</label>)}</div></fieldset>
        <p className="mt-3 text-xs text-muted">Specifications (fabric, blouse, dupatta, fit, length, pattern, sleeves, care) go in the Specifications box above, one per line. Only what you enter is shown on the product page.</p>
      </Card>
      <Card title="Photos">
        <ImageUploader initial={p.images || []} artHue={p.art_hue ?? 20} artKind={p.art_kind ?? "palette"} />
      </Card>
      <Card title="Appearance and visibility">
        <div className="grid gap-4 md:grid-cols-3">
          <div><label className="label" htmlFor="art_kind">Fallback artwork style</label><select id="art_kind" name="art_kind" defaultValue={p.art_kind ?? "palette"} className="field">{["palette", "brush", "canvas", "frame", "resin", "kit"].map((k) => <option key={k}>{k}</option>)}</select></div>
          <div><label className="label" htmlFor="art_hue">Fallback artwork colour (0-360)</label><input id="art_hue" name="art_hue" type="number" min={0} max={360} defaultValue={p.art_hue ?? 20} className="field" /></div>
          <div className="flex flex-col justify-end gap-2 text-sm"><label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={p.id ? !!p.published : true} /> Published</label><label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={!!p.featured} /> Featured</label></div>
        </div>
        <p className="mt-3 text-xs text-muted">The artwork style and colour are used as a fallback when a product has no photos.</p>
        <fieldset className="mt-4"><legend className="label">Collections</legend><div className="flex flex-wrap gap-4 text-sm">{cols.map((c) => <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="collections" value={c.id} defaultChecked={p.collectionIds?.includes(c.id)} /> {c.name}</label>)}</div></fieldset>
      </Card>
      <Card title="Variants and SKUs">
        {p.variants && p.variants.length > 0 && (
          <div className="mb-4 space-y-2">{p.variants.map((v) => (
            <div key={v.id} className="grid items-end gap-2 md:grid-cols-[110px_1fr_1fr_90px_90px]">
              <div><p className="label">SKU</p><p className="text-sm">{v.sku}</p></div>
              <div><label className="label" htmlFor={`v_${v.id}_label`}>Label</label><input id={`v_${v.id}_label`} name={`v_${v.id}_label`} defaultValue={v.label} className="field" /></div>
              <div><label className="label" htmlFor={`v_${v.id}_colour`}>Colour</label><input id={`v_${v.id}_colour`} name={`v_${v.id}_colour`} defaultValue={v.colour} className="field" /></div>
              <div><label className="label" htmlFor={`v_${v.id}_low`}>Low at</label><input id={`v_${v.id}_low`} name={`v_${v.id}_low`} type="number" min={0} defaultValue={v.low_stock} className="field" /></div>
              <div><p className="label">Stock</p><p className="text-sm">{v.stock} <span className="text-xs text-muted">(edit in Inventory)</span></p></div>
            </div>))}</div>
        )}
        <p className="label">Add variants (SKU is generated)</p>
        <div className="space-y-2">{[0, 1].map((i) => (
          <div key={i} className="grid gap-2 md:grid-cols-3"><input name={`nv_${i}_label`} placeholder="Label, e.g. 60ml" aria-label={`New variant ${i + 1} label`} className="field" /><input name={`nv_${i}_colour`} placeholder="Colour" aria-label={`New variant ${i + 1} colour`} className="field" /><input name={`nv_${i}_stock`} type="number" min={0} placeholder="Opening stock" aria-label={`New variant ${i + 1} stock`} className="field" /></div>))}</div>
      </Card>
      <div className="flex gap-3"><button className="btn btn-dark">Save product</button></div>
    </form>
  );
}
