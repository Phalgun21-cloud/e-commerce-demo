import Link from "next/link";
import { Suspense } from "react";
import { allColours, allSizes, categories, collections, listProducts, OCCASIONS, STYLES } from "@/server/catalog";
import { parseListing } from "@/server/listing";
import { ShopGrid, ShopToolbar } from "./ShopGrid";
import { FilterDrawer } from "./FilterDrawer";
import { SiteImage } from "./SiteImage";
import { swatch } from "./swatch";

type SP = Record<string, string | string[] | undefined>;
const PRICES: [string, string, string][] = [["", "", "Any price"], ["", "3000", "Under ₹3,000"], ["3000", "8000", "₹3,000 – ₹8,000"], ["8000", "20000", "₹8,000 – ₹20,000"], ["20000", "", "Above ₹20,000"]];

/**
 * One listing for every collection page. `base` filters are fixed by the route (e.g. department=ethnic);
 * everything else comes from the URL, so filters, sorting and paging are shareable and work without JS.
 */
export async function ProductListing({ path, sp, base = {}, title, eyebrow, intro, banner }: {
  path: string; sp: SP; base?: Record<string, string>; title: string; eyebrow?: string; intro?: string; banner?: { src: string; alt: string } | null;
}) {
  const { opts, values, query } = parseListing(sp, base);
  const page = Math.max(1, Number((Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1));
  const res = await listProducts({ ...opts, page, pageSize: 12 });
  const cats = (await categories()).filter((c) => !base.department || c.department === base.department);
  const cols = await collections();
  const sizes = await allSizes();
  const colours = await allColours();
  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...values, ...over })) if (v && !(k in base) && k !== "page") p.set(k, v);
    const s = p.toString();
    return s ? `${path}?${s}` : path;
  };
  const chipDefs: [string, string][] = [
    ["category", cats.find((c) => c.slug === values.category)?.name || values.category], ["collection", cols.find((c) => c.slug === values.collection)?.name || values.collection],
    ["occasion", values.occasion !== "any-occasion" ? values.occasion : ""], ["style", values.style], ["size", values.size && `Size ${values.size}`], ["colour", values.colour], ["q", values.q && `“${values.q}”`],
    ["min", values.min && `From ₹${Number(values.min).toLocaleString("en-IN")}`], ["max", values.max && `Up to ₹${Number(values.max).toLocaleString("en-IN")}`],
    ["stock", values.stock && "In stock"], ["custom", values.custom && "Custom stitching"],
  ];
  const chips = chipDefs.filter(([k, l]) => l && !(k in base)).map(([k, l]) => ({ label: l as string, href: qs({ [k]: "" }) }));
  const priceKey = `${values.min || ""}-${values.max || ""}`;

  return (
    <div>
      {banner ? (
        <section className="relative h-[32svh] min-h-[240px] overflow-hidden bg-studio text-paper sm:h-[38svh]">
          <SiteImage src={banner.src} alt={banner.alt} sizes="100vw" preload className="object-[50%_25%] opacity-90" />
          <div className="absolute inset-0 bg-gradient-to-t from-studio/80 via-studio/20 to-transparent" />
          <div className="relative mx-auto flex h-full max-w-[1360px] flex-col justify-end px-4 pb-7 sm:px-8">
            <nav aria-label="Breadcrumb" className="text-xs text-paper/80"><Link href="/" className="link-draw">Home</Link> / <Link href="/collections" className="link-draw">Collections</Link> / <span>{title}</span></nav>
            {eyebrow && <p className="eyebrow mt-4 text-paper/80">{eyebrow}</p>}
            <h1 className="t-section mt-2">{title}</h1>
            {intro && <p className="mt-3 max-w-xl text-paper/85">{intro}</p>}
          </div>
        </section>
      ) : (
        <div className="mx-auto max-w-[1360px] px-4 pt-8 sm:px-8">
          <nav aria-label="Breadcrumb" className="text-xs text-muted"><Link href="/" className="link-draw">Home</Link> / <span className="text-ink">{title}</span></nav>
          {eyebrow && <p className="eyebrow mt-4 text-accent-dark">{eyebrow}</p>}
          <h1 className="t-section mt-2">{title}</h1>
          {intro && <p className="mt-3 max-w-xl text-muted">{intro}</p>}
        </div>
      )}

      <div className="mx-auto max-w-[1360px] px-4 pb-10 sm:px-8">
        {/* Quick category switcher */}
        <nav aria-label="Categories" className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ slug: "all", name: "All", count: 0 }, ...cats.filter((c) => c.count > 0)].map((c) => {
            const on = c.slug === "all" ? path === "/collections/all" : path === `/collections/${c.slug}` || values.category === c.slug;
            return (
              <Link key={c.slug} href={`/collections/${c.slug}`} aria-current={on ? "page" : undefined}
                className={`shrink-0 border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition ${on ? "border-ink bg-ink text-lime" : "border-line bg-white hover:border-ink"}`}>
                {c.name}{c.count ? <span className="ml-1.5 text-muted">{c.count}</span> : null}
              </Link>
            );
          })}
        </nav>
        <div className="mt-4"><Suspense><ShopToolbar total={res.total} chips={chips} /></Suspense></div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[230px_1fr]">
          <FilterDrawer>
            <form method="get" action={path} className="space-y-5 text-sm">
              {values.q && !("q" in base) && <input type="hidden" name="q" value={values.q} />}
              {values.sort && <input type="hidden" name="sort" value={values.sort} />}
              {!("category" in base) && cats.length > 1 && (
                <div><label className="label" htmlFor="f-category">Category</label>
                  <select id="f-category" name="category" defaultValue={values.category || ""} className="field"><option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.slug}>{c.name} ({c.count})</option>)}</select></div>
              )}
              {!("occasion" in base) && (
                <div><label className="label" htmlFor="f-occasion">Occasion</label>
                  <select id="f-occasion" name="occasion" defaultValue={values.occasion || ""} className="field"><option value="">Any occasion</option>{OCCASIONS.map((o) => <option key={o}>{o}</option>)}</select></div>
              )}
              <div><label className="label" htmlFor="f-style">Style</label>
                <select id="f-style" name="style" defaultValue={values.style || ""} className="field"><option value="">Any style</option>{STYLES.map((o) => <option key={o}>{o}</option>)}</select></div>
              <fieldset><legend className="label">Price</legend>
                <div className="space-y-1">{PRICES.map(([mn, mx, l]) => (
                  <label key={l} className="flex min-h-9 cursor-pointer items-center gap-2"><input type="radio" name="price" value={`${mn}-${mx}`} defaultChecked={priceKey === `${mn}-${mx}`} className="accent-[#302721]" data-min={mn} data-max={mx} />{l}</label>
                ))}</div>
              </fieldset>
              <fieldset><legend className="label">Size</legend>
                <div className="flex flex-wrap gap-1.5">
                  <label className="flex h-9 min-w-9 cursor-pointer items-center justify-center border border-line px-2 text-xs has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper"><input type="radio" name="size" value="" defaultChecked={!values.size} className="sr-only" />Any</label>
                  {sizes.map((s) => <label key={s} className="flex h-9 min-w-9 cursor-pointer items-center justify-center border border-line px-2 text-xs has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper"><input type="radio" name="size" value={s} defaultChecked={values.size === s} className="sr-only" />{s}</label>)}
                </div>
              </fieldset>
              <div><label className="label" htmlFor="f-colour">Colour</label>
                <select id="f-colour" name="colour" defaultValue={values.colour || ""} className="field"><option value="">Any colour</option>{colours.map((c) => <option key={c}>{c}</option>)}</select>
                {values.colour && <span className="mt-1 inline-block h-3 w-3 rounded-full ring-1 ring-ink/20" style={{ background: swatch(values.colour) }} aria-hidden="true" />}</div>
              <fieldset><legend className="label">Availability</legend>
                <label className="flex min-h-9 items-center gap-2"><input type="checkbox" name="stock" value="1" defaultChecked={values.stock === "1"} className="h-4 w-4 accent-[#302721]" /> In stock only</label>
                {(base.department !== "western") && <label className="flex min-h-9 items-center gap-2"><input type="checkbox" name="custom" value="1" defaultChecked={values.custom === "1"} className="h-4 w-4 accent-[#302721]" /> Custom stitching available</label>}
              </fieldset>
              <div className="flex gap-2"><button className="btn btn-dark flex-1">Apply</button><Link href={path} className="btn btn-line">Reset</Link></div>
            </form>
          </FilterDrawer>
          <div>
            {res.products.length === 0 ? (
              <div className="bg-linen/60 px-6 py-20 text-center"><p className="font-display text-3xl">Nothing matches those filters.</p><p className="mt-2 text-muted">Try removing a filter or browse the full collection.</p><Link href={path} className="btn btn-dark mt-6">Clear filters</Link></div>
            ) : (
              <Suspense><ShopGrid key={query} initial={res.products} pages={res.pages} startPage={page} query={query} /></Suspense>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
