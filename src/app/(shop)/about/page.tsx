import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/server/settings";
import { SiteImage } from "@/components/SiteImage";
import { RichText } from "@/components/RichText";

export const metadata: Metadata = { title: "About Us", description: "Checkout makes streetwear and modern Western essentials for a generation that dresses for itself." };

export default async function About() {
  const s = await getSettings();
  return (
    <div>
      <section className="relative h-[60svh] min-h-[360px] overflow-hidden bg-studio text-paper">
        <SiteImage src="/images/editorial/philosophy.webp" alt="Model in a long black coat" sizes="100vw" preload className="opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-studio/80 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1360px] flex-col justify-end px-4 pb-12 sm:px-8"><p className="eyebrow text-paper/80">About Checkout</p><h1 className="t-section mt-2">{s.story_title}</h1></div>
      </section>
      <div className="mx-auto grid max-w-5xl gap-12 px-4 py-16 sm:px-8 md:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4 text-[17px] leading-relaxed text-ink/90"><RichText text={s.story_text} />
          <p>Every drop is built around fit and fabric: heavyweight cottons, honest denim and outerwear made to be layered. Oversized when you want it, sharp when you need it.</p>
          <div className="flex flex-wrap gap-3 pt-4"><Link href="/collections/new-arrivals" className="btn btn-dark">Shop New Arrivals</Link><Link href="/collections/streetwear" className="btn btn-line">Shop Streetwear</Link></div>
        </div>
        <div className="relative aspect-[3/4] overflow-hidden bg-linen"><SiteImage src="/images/editorial/western-identity.webp" alt="Model in an oversized tee" sizes="(min-width: 768px) 40vw, 100vw" /></div>
      </div>
      <p className="mx-auto max-w-5xl px-4 pb-10 text-xs text-muted sm:px-8">Demonstration copy and imagery. Replace with Checkout Clothing Store&apos; verified story and photographs in Admin &gt; Content.</p>
    </div>
  );
}
