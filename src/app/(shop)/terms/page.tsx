import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";
export const metadata: Metadata = { title: "Terms of service" };
export default function Page() {
  return (<InfoPage title="Terms of service" legal={true}><p>By placing an order you agree to provide accurate information and to pay the total shown at checkout. Prices include GST. We may cancel orders affected by pricing or stock errors and will refund any payment.</p></InfoPage>);
}
