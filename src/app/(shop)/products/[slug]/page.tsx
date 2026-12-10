import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { complementary, getProduct, related } from "@/server/catalog";
import { getSettings } from "@/server/settings";
import { ProductBuy } from "@/components/ProductBuy";
import { Gallery } from "@/components/Gallery";
import { ProductCard } from "@/components/ProductCard";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { Carousel } from "@/components/Carousel";
import { Reveal } from "@/components/Reveal";
import { Stars } from "@/components/Decor";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Product not found" };
  const img = p.images[0]?.src;
  return { title: p.name, description: p.description.slice(0, 155), alternates: { canonical: `/products/${p.slug}` }, openGraph: { title: p.name, description: p.description.slice(0, 155), type: "website", images: img ? [img] : undefined } };
}

function Accordion({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group border-b border-line" open={open}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between py-3 text-xs font-medium uppercase tracking-[0.14em] [&::-webkit-details-marker]:hidden">
        {title}<ChevronDown size={16} className="transition-transform duration-300 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

const ROW = "w-[64cqw] sm:w-[40cqw] lg:w-[calc((100cqw-4.5rem)/4)]";

export default async function ProductPage({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const s = await getSettings();
  const rel = await related(p.id, p.category_id);
  const look = await complementary(p.id, p.category_id, 6);
  const inStock = p.variants.some((v) => v.stock > 0);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, sku: p.variants[0]?.sku,
    image: p.images.map((i) => site + i.src),
    offers: { "@type": "Offer", priceCurrency: "INR", price: p.price, availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
  };
  const avg = p.reviews.length ? p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => [n, p.reviews.filter((r) => r.rating === n).length] as const);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="text-xs text-muted"><Link href="/" className="link-draw hover:text-ink">Home</Link> / <Link href={`/collections/${p.category_slug}`} className="link-draw hover:text-ink">{p.category_name}</Link> / <span className="text-ink">{p.name}</span></nav>
      <div className="mt-6 grid gap-10 md:grid-cols-[1.15fr_1fr] lg:gap-16">
        <Gallery images={p.images} hue={p.art_hue} kind={p.art_kind} name={p.name} />
        <div className="md:sticky md:top-24 md:self-start">
          <p className="eyebrow text-muted">{p.category_name}</p>
          <h1 className="mt-2 text-[clamp(2.2rem,1.6rem+2vw,3.4rem)] leading-[1.04]">{p.name}</h1>
          {p.reviews.length > 0 && <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><Stars value={avg} className="text-accent-dark" /> {avg.toFixed(1)} · {p.reviews.length} demo review{p.reviews.length > 1 ? "s" : ""}</a>}
          <ProductBuy productId={p.id} name={p.name} price={p.price} compare={p.compare_price} variants={p.variants} wa={s.whatsapp_number} slug={p.slug} imageCount={p.images.length} firstImage={p.images[0]?.src}
            customStitching={!!p.custom_stitching}
            delivery={{ standard: s.standard_days, express: s.express_days, expressFee: Number(s.express_fee || 0), freeAbove: Number(s.free_shipping_above || 0) }} />
          <div className="mt-6 border-t border-line">
            <Accordion title="Description" open><p className="text-[15px] leading-relaxed">{p.description}</p></Accordion>
            <Accordion title="Specifications" open><dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">{[...(p.occasions ? [["Occasion", p.occasions.split(",").join(", ")]] : []), ...(p.style ? [["Style", p.style]] : []), ...p.specs].map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl></Accordion>
            <Accordion title="Shipping & returns">
              <p className="text-sm text-muted">Ships across India in 1–2 working days. Free shipping above ₹{Number(s.free_shipping_above).toLocaleString("en-IN")}. Unopened items can be returned within 7 days. <Link className="underline" href="/returns-policy">Read the policy</Link>.</p>
            </Accordion>
          </div>
        </div>
      </div>

      {look.length > 0 && (
        <section className="-mx-4 mt-24 sm:mx-0">
          <Reveal className="mb-8 px-4 sm:px-0"><p className="eyebrow text-accent-dark">Complete the look</p><h2 className="t-section mt-2">Pairs <em>well</em> with</h2></Reveal>
          <Carousel label="Complete the look" slideClass={ROW}>{look.map((r) => <ProductCard key={r.id} p={r} />)}</Carousel>
        </section>
      )}

      {p.reviews.length > 0 && (
        <section id="reviews" className="mt-24 scroll-mt-28">
          <div className="grid gap-10 md:grid-cols-[280px_1fr]">
            <div>
              <h2 className="t-section">Reviews</h2>
              <p className="mt-4 font-display text-6xl leading-none">{avg.toFixed(1)}</p>
              <Stars value={avg} className="mt-2 text-accent-dark" />
              <p className="mt-2 text-sm text-muted">{p.reviews.length} demo review{p.reviews.length > 1 ? "s" : ""}</p>
              <ul className="mt-5 space-y-1.5 text-xs text-muted">
                {dist.map(([n, c]) => <li key={n} className="flex items-center gap-2"><span className="w-8">{n} star</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-linen"><span className="block h-full bg-accent-dark" style={{ width: `${(c / p.reviews.length) * 100}%` }} /></span><span className="w-4 text-right tabular-nums">{c}</span></li>)}
              </ul>
              <p className="mt-5 rounded-xs bg-linen px-3 py-2 text-xs text-muted">Demo content: sample reviews for this fictional store, not verified purchases.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {p.reviews.map((r, i) => (
                <Reveal key={i} delay={i * 0.05} className="rounded-md bg-paper p-6 shadow-card ring-1 ring-line/70">
                  <Stars value={r.rating} className="text-accent-dark" />
                  <p className="mt-3 text-[15px] leading-relaxed">{r.body}</p>
                  <p className="mt-4 text-xs uppercase tracking-wider text-muted">{r.author} · demo review</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {rel.length > 0 && (
        <section className="-mx-4 mt-24 sm:mx-0">
          <Reveal className="mb-8 px-4 sm:px-0"><p className="eyebrow text-accent-dark">More in {p.category_name}</p><h2 className="t-section mt-2">You may <em>also</em> like</h2></Reveal>
          <Carousel label="You may also like" slideClass={ROW}>{rel.map((r) => <ProductCard key={r.id} p={r} />)}</Carousel>
        </section>
      )}
      <RecentlyViewed exclude={p.id} />
    </div>
  );
}
