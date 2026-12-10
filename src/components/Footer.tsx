import Link from "next/link";
import { brand } from "@/config/brand";
import { BackToTop } from "./BackToTop";

// Generic payment marks (no third-party logos).
function PayMark({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="flex h-8 items-center gap-1.5 rounded-xs border border-paper/20 px-2.5 text-[11px] uppercase tracking-wider text-paper/80" title={label}>
      <svg viewBox="0 0 20 14" className="h-3.5 w-5" aria-hidden="true">{children}</svg>{label}
    </span>
  );
}

export function Footer({ name, email, phone, instagram, whatsapp }: { name: string; email: string; phone: string; instagram: string; whatsapp: string }) {
  const col = (title: string, links: [string, string][]) => (
    <div>
      <h3 className="font-sans text-xs font-medium uppercase tracking-[0.16em] text-paper">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm text-paper/70">{links.map(([l, h]) => <li key={l}><Link href={h} className="link-draw hover:text-paper">{l}</Link></li>)}</ul>
    </div>
  );
  return (
    <footer className="on-dark grain mt-24 overflow-hidden bg-studio text-paper">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-10 pt-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="max-w-xs font-display text-3xl italic leading-tight text-paper/90">{brand.tagline} <span className="not-italic text-paper/60">Delivered across India.</span></p>
          <p className="mt-6 text-sm text-paper/70">{email}<br />{phone}</p>
          <p className="mt-3 flex gap-4 text-sm"><a href={instagram} target="_blank" rel="noopener noreferrer" className="link-draw">Instagram</a><a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="link-draw">WhatsApp</a></p>
        </div>
        {col("Shop", [["New Arrivals", "/collections/new-arrivals"], ["Western", "/collections/western"], ["Denim", "/collections/denim-edit"], ["Streetwear", "/collections/streetwear"], ["Collections", "/collections"], ["Wishlist", "/wishlist"]])}
        {col("Customer Support", [["Contact", "/contact"], ["FAQs", "/faq"], ["Track Order", "/track-order"], ["Size Guide", "/size-guide"], ["Shipping Policy", "/shipping-policy"], ["Returns & Exchanges", "/returns-policy"]])}
        {col("Checkout", [["About Checkout", "/about"], ["Privacy Policy", "/privacy-policy"], ["Terms & Conditions", "/terms"], ["My Account", "/account"]])}
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 sm:px-6" aria-label="Payment methods accepted">
        <PayMark label="UPI"><path d="M3 12 9 2h3L6 12z M10 12l6-10h1.5l-6 10z" fill="currentColor" /></PayMark>
        <PayMark label="Cards"><rect x="1" y="2" width="18" height="11" rx="2" fill="none" stroke="currentColor" /><rect x="1" y="5" width="18" height="2" fill="currentColor" /></PayMark>
        <PayMark label="Netbanking"><path d="M2 6 10 2l8 4M3 7v5M7 7v5M13 7v5M17 7v5M2 13h16" fill="none" stroke="currentColor" /></PayMark>
        <PayMark label="Cash on delivery"><rect x="1" y="3" width="18" height="9" rx="1" fill="none" stroke="currentColor" /><circle cx="10" cy="7.5" r="2" fill="currentColor" /></PayMark>
      </div>
      <p aria-hidden="true" className="pointer-events-none mx-auto mt-10 max-w-7xl select-none whitespace-nowrap px-2 text-center font-display leading-none tracking-[0.08em] text-paper/[0.07] text-[clamp(3.4rem,15.5vw,13.5rem)]">{name}</p>
      <div className="border-t border-paper/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-paper/60 sm:px-6">
          <p>{brand.demoNotice} © {new Date().getFullYear()} {brand.shortName}.</p>
          <BackToTop />
        </div>
      </div>
    </footer>
  );
}
