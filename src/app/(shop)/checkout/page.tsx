import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutClient } from "./CheckoutClient";
import { getSettings } from "@/server/settings";
import { isGatewayLive } from "@/server/payments";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const s = await getSettings();
  return (
    <Suspense>
      <CheckoutClient codEnabled={s.cod_enabled === "1"} onlineEnabled={s.online_enabled === "1"} codMax={Number(s.cod_max_order)} live={isGatewayLive()} deliveryInfo={{ standard: s.standard_days, express: s.express_days, expressFee: Number(s.express_fee || 0) }} />
    </Suspense>
  );
}
