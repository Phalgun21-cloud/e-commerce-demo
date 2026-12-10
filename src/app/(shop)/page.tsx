import Link from "next/link";
import { ArrowRight, ArrowUpRight, Banknote, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { categories, collections, listProducts } from "@/server/catalog";
import { getSettings } from "@/server/settings";
import { all } from "@/server/db";
import { ProductCard } from "@/components/ProductCard";
import { SiteImage } from "@/components/SiteImage";
import { Carousel } from "@/components/Carousel";
import { Reveal, RevealGroup, RevealItem } from "@/components/Reveal";
import { Drift } from "@/components/Fashion";
import { NewsletterForm } from "@/components/NewsletterForm";
import { HeroSlider, type Slide } from "@/components/HeroSlider";
import { ProductTabs } from "@/components/ProductTabs";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { ShopTheLook, type Look } from "@/components/ShopTheLook";

function Head({ title, link }: { title: React.ReactNode; link?: [string, string] }) {
  return (
    <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-3 px-4 sm:px-0">
      <h2 className="t-display text-[clamp(2rem,4.6vw,3.6rem)] italic">{title}</h2>
      {link && <Link href={link[1]} className="link-draw inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]">{link[0]} <ArrowRight size={13} /></Link>}
    </Reveal>
  );
}

export default async function Home() {
  const s = await getSettings();
  const newest = (await listProducts({ sort: "newest", pageSize: 8 })).products;
  const best = (await listProducts({ sort: "best", pageSize: 8 })).products;
  const under = (await listProducts({ maxPrice: 1999, sort: "price-asc", pageSize: 8 })).products;
  const fav = (await listProducts({ featured: true, pageSize: 10 })).products;
  const cats = (await categories()).filter((c) => c.count > 0);
  const cols = await collections();
  const gallery = await all<{ id: number; src: string; alt: string; link: string }>("SELECT id, src, alt, link FROM gallery ORDER BY sort, id LIMIT 12");
  const bySlug = new Map((await listProducts({ pageSize: 200 })).products.map((p) => [p.slug, p]));
  const spot = (x: number, y: number, slug: string) => { const product = bySlug.get(slug); return product ? [{ x, y, product }] : []; };
  const looks: Look[] = [
    { id: "l1", title: "Look 01", img: "/images/collections/col-streetwear.webp", alt: "Model in a black oversized tee and light cargo pants in a warehouse",
      spots: [...spot(64, 50, "heavyweight-oversized-tee-black"), ...spot(63, 77, "sand-cargo-trousers")] },
    { id: "l2", title: "Look 02", img: "/images/hero/slide-4.webp", alt: "Two models in a black overshirt, an olive jacket and wide pants",
      spots: [...spot(62, 40, "olive-field-jacket"), ...spot(33, 42, "satin-wrap-shirt"), ...spot(64, 70, "black-parachute-cargo"), ...spot(33, 68, "olive-utility-cargo")] },
  ].filter((l) => l.spots.length > 0);
  const freeAbove = Number(s.free_shipping_above || 0);
  const trust = [
    { Icon: Truck, title: freeAbove > 0 ? `Free shipping over ₹${freeAbove.toLocaleString("en-IN")}` : "Fast shipping", text: "Delivered across India", href: "/shipping-policy" },
    { Icon: RotateCcw, title: "Easy returns", text: "Hassle-free exchanges", href: "/returns-policy" },
    ...(s.cod_enabled === "1" ? [{ Icon: Banknote, title: "Cash on delivery", text: "Pay when it arrives", href: "/faq" }] : []),
    { Icon: ShieldCheck, title: "Secure checkout", text: "UPI, cards and netbanking", href: "/faq" },
  ];
  const ticker = ["Free shipping above ₹1,999", "New drops every week", "Easy 7-day returns", "Not made to blend in", "Cash on delivery available"];

  const pick = async (slug: string) => {
    const r = (await all<{ name: string; slug: string; price: number; images: string }>("SELECT name, slug, price, images FROM products WHERE slug=? AND published=1", slug))[0];
    if (!r) return undefined;
    let image = ""; try { image = JSON.parse(r.images || "[]")[0]?.src ?? ""; } catch { /* none */ }
    return image ? { name: r.name, slug: r.slug, price: r.price, image } : undefined;
  };
  const hw = s.hero_title.trim().split(" ");
  const cut = Math.max(1, hw.length - 2);
  const slides: Slide[] = [
    { img: "/images/hero/hero.webp", mobile: "/images/hero/hero-mobile.webp", alt: "Model in a black blazer and sunglasses", kicker: "New season · Drop 01", title: hw.slice(0, cut).join(" "), outline: hw.slice(cut).join(" "), text: s.hero_text, cta: ["Explore the collection", "/collections/all"], product: await pick("oversized-biker-jacket") },
    { img: "/images/hero/slide-2.webp", alt: "Model in a black tee and checked trousers", kicker: "Streetwear", title: "Loud. Loose.", outline: "Yours.", product: await pick("heavyweight-oversized-tee-black"), text: "Oversized tees, hoodies and cargos built to live in.", cta: ["Shop streetwear", "/collections/streetwear"], pos: "object-[50%_30%]" },
    { img: "/images/hero/slide-3.webp", alt: "Model in a cropped tee and baggy light-wash jeans", kicker: "The denim edit", title: "Washed. Baggy.", outline: "Layered.", product: await pick("baggy-straight-jeans"), text: "Vintage-wash jackets and jeans that pool over sneakers.", cta: ["Shop denim", "/collections/denim-edit"], pos: "object-[50%_25%]" },
    { img: "/images/hero/slide-4.webp", alt: "Two models in caps, bombers and wide cargo pants", kicker: "Essentials", title: "Everyday,", outline: "upgraded.", product: await pick("olive-flight-bomber"), text: "The pieces you will reach for every single day.", cta: ["Shop essentials", "/collections/essentials"], pos: "object-[50%_35%]" },
  ];

  return (
    <>
      <HeroSlider slides={slides} />

      {/* Ticker */}
      <div className="overflow-hidden border-y border-ink bg-lime py-2.5 text-ink" aria-hidden="true">
        <div className="marquee">
          {[0, 1].map((r) => <div key={r} className="flex shrink-0">{ticker.map((t) => <span key={t + r} className="flex items-center gap-6 px-6 text-xs font-bold uppercase tracking-[0.18em]">{t}<span>✦</span></span>)}</div>)}
        </div>
      </div>

      {/* Shop by category */}
      <section className="mt-14 sm:mx-auto sm:max-w-[1360px] sm:px-8">
        <Head title="Shop by category" link={["Shop all", "/collections/all"]} />
        <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:gap-5 sm:px-0">
          {cats.map((c) => (
            <Link key={c.id} href={`/collections/${c.slug}`} className="group w-[26vw] max-w-[150px] shrink-0 snap-start text-center sm:w-[132px]">
              <div className="relative aspect-square overflow-hidden rounded-full border-2 border-transparent bg-linen transition group-hover:border-ink">
                {c.image && <SiteImage src={c.image} alt="" sizes="150px" className="object-[50%_20%] transition-transform duration-700 group-hover:scale-110" />}
              </div>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.08em]">{c.name}</p>
              <p className="text-[11px] text-muted">{c.count} styles</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Tabbed products */}
      <section className="mt-16 sm:mx-auto sm:max-w-[1360px] sm:px-8">
        <Head title={<>Just <span className="hl-lime">dropped.</span></>} />
        <ProductTabs tabs={[{ label: "New in", href: "/collections/new-arrivals", items: newest }, { label: "Bestsellers", href: "/collections/bestsellers", items: best }, { label: "Under ₹1,999", href: "/collections/all?price=0-1999", items: under }]} />
      </section>

      {/* Personal: only shows once the shopper has viewed products */}
      <div className="sm:mx-auto sm:max-w-[1360px] sm:px-8"><RecentlyViewed exclude={0} className="mt-20" /></div>

      {/* Shop by vibe */}
      <section className="mx-auto mt-20 max-w-[1360px] px-4 sm:px-8">
        <Head title="Shop the vibe" link={["All collections", "/collections"]} />
        <RevealGroup className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
          {cols.map((c) => (
            <RevealItem key={c.id}>
              <Link href={`/collections/${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-linen sm:aspect-[5/4]">
                {c.image && <SiteImage src={c.image} alt="" sizes="(min-width: 1024px) 32vw, 50vw" className="transition-transform duration-[1200ms] group-hover:scale-[1.06]" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-white sm:p-5">
                  <div><h3 className="t-display text-2xl italic sm:text-3xl">{c.name}</h3><p className="mt-1 hidden text-xs text-white/80 sm:block">{c.blurb}</p></div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-lime text-ink transition group-hover:rotate-45"><ArrowUpRight size={16} /></span>
                </div>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </section>

      {/* Campaign */}
      <section className="on-dark relative mt-20 h-[62svh] min-h-[420px] overflow-hidden bg-ink text-white">
        <Drift speed={90} className="absolute inset-0 -my-20"><SiteImage src="/images/editorial/campaign.webp" alt="Model in black with sunglasses, black and white portrait" sizes="100vw" className="object-[50%_30%] opacity-70" /></Drift>
        <div className="relative mx-auto flex h-full max-w-[1360px] flex-col justify-center px-4 sm:px-8">
          <Reveal>
            <h2 className="t-display max-w-3xl text-[clamp(2.6rem,7vw,6rem)] italic">{s.campaign_title}</h2>
            <p className="mt-4 max-w-md text-white/85">{s.campaign_text}</p>
            <Link href="/collections/new-season" className="btn btn-lime mt-6">Shop the campaign</Link>
          </Reveal>
        </div>
      </section>

      {/* Cult favourites */}
      <section className="mt-20 sm:mx-auto sm:max-w-[1360px] sm:px-8">
        <Head title="The cult favourites." link={["Shop bestsellers", "/collections/bestsellers"]} />
        <Carousel label="Cult favourites" variant="row" slideClass="w-[46cqw] sm:w-[31cqw] lg:w-[calc((100cqw-6rem)/5)]">
          {fav.map((p) => <ProductCard key={p.id} p={p} />)}
        </Carousel>
      </section>

      {/* Shop the look */}
      {looks.length > 0 && (
        <section className="mx-auto mt-20 max-w-[1360px] px-4 sm:px-8">
          <Head title="Shop the look." link={["More streetwear", "/collections/streetwear"]} />
          <ShopTheLook looks={looks} />
          <p className="mt-3 text-xs text-muted">Pieces shown are the closest matches from our catalogue (demo styling).</p>
        </section>
      )}

      {/* Philosophy */}
      <section className="mx-auto mt-20 grid max-w-[1360px] items-center gap-8 px-4 sm:px-8 md:grid-cols-[1.2fr_1fr]">
        <Reveal>
          <h2 className="t-display text-[clamp(2.4rem,5.5vw,4.6rem)] italic">{s.story_title}</h2>
          <p className="mt-4 max-w-lg leading-relaxed text-muted">{s.story_text}</p>
          <Link href="/about" className="btn btn-dark mt-6">About Checkout</Link>
        </Reveal>
        <div className="relative aspect-[4/5] max-h-[560px] overflow-hidden bg-linen">
          <Drift speed={40} className="absolute inset-0 -my-10"><SiteImage src="/images/editorial/philosophy.webp" alt="Model in a long black coat against dark stone" sizes="(min-width: 768px) 40vw, 100vw" /></Drift>
        </div>
      </section>

      {/* Social */}
      {gallery.length > 0 && (
        <section className="mx-auto mt-20 max-w-[1360px] px-4 sm:px-8">
          <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 className="t-display text-[clamp(2rem,4.6vw,3.6rem)] italic">#WearCheckout</h2>
            <a href={s.instagram_url} target="_blank" rel="noopener noreferrer" className="btn btn-dark">Follow on Instagram</a>
          </Reveal>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {gallery.map((g) => (
              <a key={g.id} href={g.link || s.instagram_url} target="_blank" rel="noopener noreferrer" className="group relative block aspect-square overflow-hidden bg-linen">
                <SiteImage src={g.src} alt={g.alt} sizes="(min-width: 640px) 16vw, 33vw" className="grayscale transition duration-700 group-hover:scale-110 group-hover:grayscale-0" />
              </a>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Demo imagery. Replace with your own posts in Admin &gt; Content.</p>
        </section>
      )}

      {/* Service promises */}
      <section aria-label="Why shop with us" className="mx-auto mt-20 max-w-[1360px] px-4 sm:px-8">
        <ul className="grid grid-cols-2 border border-line bg-white lg:grid-cols-4">
          {trust.map(({ Icon, title, text, href }, k) => (
            <li key={title} className={`border-line ${k % 2 ? "border-l" : ""} ${k >= 2 ? "border-t lg:border-t-0" : ""} ${k > 0 ? "lg:border-l" : ""}`}>
              <Link href={href} className="group flex h-full items-center gap-3 p-4 transition hover:bg-paper sm:p-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-ink text-lime transition group-hover:bg-lime group-hover:text-ink"><Icon size={20} /></span>
                <span><span className="block text-sm font-semibold leading-tight">{title}</span><span className="block text-xs text-muted">{text}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Newsletter */}
      <section className="mx-auto mt-20 max-w-[1360px] px-4 sm:px-8">
        <div className="on-dark relative overflow-hidden bg-ink px-6 py-12 text-white sm:px-12 md:grid md:grid-cols-2 md:items-center md:gap-10">
          <div>
            <h2 className="t-display text-[clamp(2.4rem,5vw,4.2rem)] italic">Get first <span className="text-lime">access.</span></h2>
            <p className="mt-3 max-w-md text-white/80">New drops, early access and members-only updates. No spam.</p>
          </div>
          <div className="mt-6 md:mt-0"><NewsletterForm /></div>
        </div>
      </section>
    </>
  );
}
