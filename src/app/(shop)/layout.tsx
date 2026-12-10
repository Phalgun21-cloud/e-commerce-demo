import { Suspense } from "react";
import { CartProvider } from "@/components/CartProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawerLazy } from "@/components/CartDrawerLazy";
import { NavProgress } from "@/components/NavProgress";
import { TabBar } from "@/components/TabBar";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { ShippingPill } from "@/components/ShippingPill";
import { getSettings } from "@/server/settings";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  // Announcement messages are edited in Admin > Content (separated by "|").
  const offers = s.announcement.split("|").map((x) => x.trim()).filter(Boolean);
  return (
    <CartProvider>
      <Suspense><NavProgress /></Suspense>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3">Skip to content</a>
      <Suspense fallback={<div className="h-[106px]" />}>
        <Header name={s.store_name} offers={offers} />
      </Suspense>
      <main id="main" className="pb-16 md:pb-0">{children}</main>
      <Footer name={s.store_name} email={s.contact_email} phone={s.contact_phone} instagram={s.instagram_url} whatsapp={s.whatsapp_number} />
      <CartDrawerLazy />
      <ShippingPill />
      <TabBar />
      <WhatsAppFab number={s.whatsapp_number} store={s.store_name} />
    </CartProvider>
  );
}
