import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { categories, collections } from "@/server/catalog";
import { SiteImage } from "@/components/SiteImage";
import { Reveal, RevealGroup, RevealItem } from "@/components/Reveal";

export const metadata: Metadata = { title: "Collections", description: "Curated edits, streetwear and Western categories.", alternates: { canonical: "/collections" } };

export default async function Collections() {
  const cols = await collections();
  const cats = await categories();
  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-10 pt-10 sm:px-8">
      <p className="eyebrow text-accent-dark">Collections</p>
      <h1 className="t-section mt-2">Curated for <em>every moment</em></h1>
      <p className="mt-3 max-w-xl text-muted">Explore our edits, or shop by category. <Link href="/collections/all" className="link-draw text-ink">Shop everything</Link>.</p>

      <RevealGroup className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cols.map((c) => (
          <RevealItem key={c.id}>
            <Link href={`/collections/${c.slug}`} data-cursor="Explore" className="group relative block aspect-[4/5] overflow-hidden bg-linen">
              {c.image && <SiteImage src={c.image} alt="" sizes="(min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw" className="transition-transform duration-[1600ms] group-hover:scale-[1.05]" />}
              <div className="absolute inset-0 bg-gradient-to-t from-studio/75 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-paper"><h2 className="font-display text-3xl">{c.name}</h2><p className="mt-1 text-sm text-paper/85">{c.blurb}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.22em]">Explore collection <ArrowUpRight size={14} /></span></div>
            </Link>
          </RevealItem>
        ))}
      </RevealGroup>

      <section className="mt-20">
          <Reveal className="flex items-end justify-between"><h2 className="t-section">Shop by category</h2><Link href="/collections/all" className="link-draw text-xs uppercase tracking-[0.2em]">Shop all</Link></Reveal>
          <div className="no-scrollbar -mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-7">
            {cats.map((c) => (
              <Link key={c.id} href={`/collections/${c.slug}`} className="group w-40 shrink-0 snap-start sm:w-auto">
                <div className="relative aspect-[3/4] overflow-hidden bg-linen">{c.image && <SiteImage src={c.image} alt="" sizes="(min-width: 1024px) 14vw, 40vw" className="transition-transform duration-[1400ms] group-hover:scale-[1.06]" />}</div>
                <p className="mt-2 font-display text-lg leading-tight">{c.name}</p><p className="text-xs text-muted">{c.count} styles</p>
              </Link>
            ))}
          </div>
        </section>

    </div>
  );
}
