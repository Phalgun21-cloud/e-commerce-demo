import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
import { RichText } from "@/components/RichText";
import { getSettings } from "@/server/settings";
export const metadata: Metadata = { title: "Shipping Policy" };
export default async function Page() {
  const s = await getSettings();
  return (
    <InfoPage title="Shipping Policy" legal>
      {s.policy_shipping ? <RichText text={s.policy_shipping} /> : (<>
        <p>Orders are dispatched within 1–2 working days. Standard delivery takes {s.standard_days}; express delivery takes {s.express_days} where available.</p>
        <h2>Charges</h2><p>Standard delivery is free above ₹{Number(s.free_shipping_above).toLocaleString("en-IN")}; below that a flat ₹{s.flat_shipping} applies. Express delivery costs ₹{s.express_fee}. Cash on delivery carries a ₹{s.cod_fee} fee.</p>
        <h2>Custom stitching</h2><p>Made-to-measure outfits ship once stitching is complete; we confirm the timeline with you before you order.</p>
        <h2>Tracking</h2><p>Once shipped, follow your parcel from your account or the Track Order page.</p>
      </>)}
    </InfoPage>
  );
}
