import Image from "next/image";
import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { getSettings } from "@/server/settings";
import { Card, Empty } from "@/components/AdminBits";
import { ImagePathField } from "@/components/ImagePathField";
import { addGalleryAction, deleteGalleryAction, deleteTestimonialAction, moveGalleryAction, saveContentAction, saveTestimonialAction } from "../content-actions";

export const metadata = { title: "Content" };

export default async function Content() {
  await requireStaff(["admin"]);
  const s = await getSettings();
  const tms = await all<{ id: number; name: string; body: string; product: string; approved: number }>("SELECT * FROM testimonials ORDER BY sort, id");
  const gallery = await all<{ id: number; src: string; alt: string; link: string }>("SELECT * FROM gallery ORDER BY sort, id");
  const area = (k: string, label: string, rows = 3, hint?: string) => (
    <div><label className="label" htmlFor={k}>{label}</label><textarea id={k} name={k} rows={rows} defaultValue={s[k]} className="field" />{hint && <p className="mt-1 text-xs text-muted">{hint}</p>}</div>
  );
  return (
    <div className="max-w-5xl space-y-4">
      <h1 className="text-2xl">Content</h1>
      <form action={saveContentAction} className="space-y-4">
        <Card title="Announcement bar and homepage">
          <div className="space-y-3">
            {area("announcement", "Announcement messages", 2, "Separate messages with | (they scroll in the top bar).")}
            <div className="grid gap-3 md:grid-cols-2">
              <div><label className="label" htmlFor="hero_title">Hero headline</label><input id="hero_title" name="hero_title" defaultValue={s.hero_title} className="field" /></div>
              <div><label className="label" htmlFor="campaign_title">Campaign title</label><input id="campaign_title" name="campaign_title" defaultValue={s.campaign_title} className="field" /></div>
            </div>
            {area("hero_text", "Hero supporting text", 2)}
            {area("campaign_text", "Campaign description", 2)}
          </div>
        </Card>
        <Card title="Brand story">
          <div className="space-y-3">
            <div><label className="label" htmlFor="story_title">Headline</label><input id="story_title" name="story_title" defaultValue={s.story_title} className="field" /></div>
            {area("story_text", "Story (shown on the homepage and About page)", 5, "Use verified business information only.")}
          </div>
        </Card>
        <Card title="Policies and FAQs">
          <div className="space-y-3">
            {area("policy_shipping", "Shipping policy", 5, "Leave blank to show the standard demo text. Blank lines start new paragraphs.")}
            {area("policy_returns", "Returns & exchanges policy", 5)}
            {area("faq", "FAQs", 6, "Write each FAQ as: Q: question on one line, then the answer on the next lines.")}
          </div>
        </Card>
        <button className="btn btn-dark">Save content</button>
      </form>

      <Card title="Testimonials">
        <p className="mb-3 text-sm text-muted">Only add genuine feedback that the customer has agreed to share. Nothing is shown on the site until you add it.</p>
        {!tms.length ? <Empty title="No testimonials yet" body="The homepage section stays hidden until you add approved feedback." /> : (
          <ul className="mb-4 divide-y divide-line">{tms.map((t) => (
            <li key={t.id} className="flex items-start justify-between gap-3 py-3 text-sm"><span><span className="font-medium">{t.name}</span>{t.product && <span className="text-muted"> · {t.product}</span>}{!t.approved && <span className="ml-2 text-xs text-amber-700">hidden</span>}<span className="block text-muted">“{t.body}”</span></span>
              <form action={deleteTestimonialAction}><input type="hidden" name="id" value={t.id} /><button className="text-xs text-rose-800 underline">Remove</button></form></li>
          ))}</ul>
        )}
        <form action={saveTestimonialAction} className="grid gap-3 md:grid-cols-2">
          <div><label className="label" htmlFor="t-name">Customer name (as approved)</label><input id="t-name" name="name" required className="field" /></div>
          <div><label className="label" htmlFor="t-product">Product (optional)</label><input id="t-product" name="product" className="field" /></div>
          <div className="md:col-span-2"><label className="label" htmlFor="t-body">Feedback</label><textarea id="t-body" name="body" rows={2} required className="field" /></div>
          <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" name="consent" required /> The customer approved publishing this feedback</label>
          <div><button className="btn btn-dark">Add testimonial</button></div>
        </form>
      </Card>

      <Card title="Instagram gallery">
        {!gallery.length ? <Empty title="No gallery images" /> : (
          <ul className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-6">{gallery.map((g, i) => (
            <li key={g.id} className="text-xs"><div className="relative aspect-square overflow-hidden bg-linen"><Image src={g.src} alt={g.alt} fill sizes="120px" className="object-cover" /></div>
              <div className="mt-1 flex gap-2">
                {i > 0 && <form action={moveGalleryAction}><input type="hidden" name="id" value={g.id} /><input type="hidden" name="dir" value="up" /><button className="underline" aria-label="Move earlier">←</button></form>}
                {i < gallery.length - 1 && <form action={moveGalleryAction}><input type="hidden" name="id" value={g.id} /><input type="hidden" name="dir" value="down" /><button className="underline" aria-label="Move later">→</button></form>}
                <form action={deleteGalleryAction}><input type="hidden" name="id" value={g.id} /><button className="text-rose-800 underline">Remove</button></form>
              </div></li>
          ))}</ul>
        )}
        <form action={addGalleryAction} className="grid items-end gap-3 md:grid-cols-[auto_1fr_1fr_auto]">
          <ImagePathField name="src" label="Image" />
          <div><label className="label" htmlFor="g-alt">Description (alt text)</label><input id="g-alt" name="alt" className="field" /></div>
          <div><label className="label" htmlFor="g-link">Instagram post link (optional)</label><input id="g-link" name="link" placeholder="https://instagram.com/p/…" className="field" /></div>
          <button className="btn btn-dark">Add</button>
        </form>
      </Card>
    </div>
  );
}
