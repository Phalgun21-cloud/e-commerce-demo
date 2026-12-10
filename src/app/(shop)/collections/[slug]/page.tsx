import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, collections, OCCASIONS } from "@/server/catalog";
import { ProductListing } from "@/components/ProductListing";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type Def = { title: string; eyebrow?: string; intro?: string; base: Record<string, string>; banner?: { src: string; alt: string } | null };
const occSlug = (o: string) => o.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Every collection URL: departments, special edits, curated collections, categories and occasions. */
async function resolve(slug: string): Promise<Def | null> {
  const fixed: Record<string, Def> = {
    all: { title: "Shop All", intro: "Every piece, every drop.", base: {} },
    western: { title: "Western", eyebrow: "Own your everyday", intro: "Streetwear, oversized fits, co-ords, dresses, denim and essentials.", base: { department: "western" }, banner: { src: "/images/editorial/western-identity.webp", alt: "Model in an oversized tee and cargo pants" } },
    "new-arrivals": { title: "New Arrivals", eyebrow: "Just dropped", intro: "The latest drops across every category.", base: { sort: "newest" }, banner: { src: "/images/collections/col-new.webp", alt: "Two models in black streetwear" } },
    bestsellers: { title: "Bestsellers", eyebrow: "The cult favourites", intro: "The pieces that keep selling out.", base: { sort: "best" }, banner: { src: "/images/editorial/campaign.webp", alt: "Model in black with sunglasses" } },
    "occasion-wear": { title: "Occasion Wear", eyebrow: "Dress for the moment", intro: "Party-ready satin, sequins and leather.", base: { occasion: "any-occasion" }, banner: { src: "/images/collections/col-occasion.webp", alt: "Models in red and black leather on a red set" } },
  };
  fixed["western-wear"] = fixed.western;
  if (fixed[slug]) return fixed[slug];
  const col = (await collections()).find((c) => c.slug === slug);
  if (col) return { title: col.name, eyebrow: "Collection", intro: col.blurb, base: { collection: col.slug }, banner: col.image ? { src: col.image, alt: col.name } : null };
  const cat = (await categories()).find((c) => c.slug === slug);
  if (cat) return { title: cat.name, eyebrow: "Category", intro: cat.intro, base: { category: cat.slug, department: cat.department }, banner: cat.image ? { src: cat.image, alt: cat.name } : null };
  const occ = OCCASIONS.find((o) => `occasion-${occSlug(o)}` === slug);
  if (occ) return { title: occ, eyebrow: "Shop by occasion", base: { occasion: occ }, banner: null };
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await resolve((await params).slug);
  if (!d) return { title: "Collection not found" };
  return { title: d.title, description: d.intro, alternates: { canonical: `/collections/${(await params).slug}` } };
}

export default async function Collection({ params, searchParams }: Props) {
  const slug = (await params).slug;
  const d = await resolve(slug);
  if (!d) notFound();
  // Occasion wear = anything tagged Festive, Wedding Guest, Party or Bridal, narrowed by the occasion filter if chosen.
  const sp = await searchParams;
  const listSp = slug === "occasion-wear" && !sp.occasion ? { ...sp, occasion: "any-occasion" } : sp;
  return <ProductListing path={`/collections/${slug}`} sp={listSp} base={d.base} title={d.title} eyebrow={d.eyebrow} intro={d.intro} banner={d.banner} />;
}
