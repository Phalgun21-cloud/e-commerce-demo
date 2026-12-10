import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { RichText } from "@/components/RichText";
import { getSettings } from "@/server/settings";
export const metadata: Metadata = { title: "Returns & Exchanges" };
export default async function Page() {
  const s = await getSettings();
  return (
    <InfoPage title="Returns & Exchanges" legal>
      {s.policy_returns ? <RichText text={s.policy_returns} /> : (<>
        <p>Unworn items with tags attached can be returned or exchanged within 7 days of delivery.</p>
        <h2>Not returnable</h2><ul><li>Custom-stitched or altered outfits</li><li>Sarees with fall/pico done on request</li><li>Items that have been worn or washed</li></ul>
        <h2>Exchanges</h2><p>Exchanges for a different size are subject to availability. Message us on WhatsApp with your order number to start an exchange.</p>
        <h2>Refunds</h2><p>Approved refunds go back to the original payment method within 5–7 working days. Cash-on-delivery orders are refunded by bank transfer.</p>
      </>)}
    </InfoPage>
  );
}
