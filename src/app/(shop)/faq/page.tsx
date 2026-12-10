import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";
import { getSettings } from "@/server/settings";
export const metadata: Metadata = { title: "FAQs" };

const DEFAULT: [string, string][] = [
  ["How long does delivery take?", "Standard delivery usually takes 4–7 working days; express is available in many cities. Enter your PIN code on a product page for an estimate."],
  ["Can I pay on delivery?", "Yes, cash on delivery is available in most areas for orders up to the limit shown at checkout."],
  ["How do I choose my size?", "Use our Size Guide for bust, waist, hip and length measurements. Unsure? Ask us on WhatsApp from any product page."],
  ["Do you offer custom stitching?", "Styles marked “Custom stitching available” can be made to your measurements. Request it from the product page and we will confirm the details first."],
  ["Can I return or exchange?", "Unworn items with tags can be returned or exchanged within 7 days. Custom-stitched pieces cannot be returned."],
  ["How do I track my order?", "Sign in to your account or use Track Order with your order number and the email or mobile you used."],
];
/** FAQ text from Admin > Content: "Q: question" lines followed by answer lines. */
function parse(text: string): [string, string][] {
  return text.split(/^Q:\s*/m).map((b) => b.trim()).filter(Boolean).map((b) => { const [q, ...a] = b.split("\n"); return [q.trim(), a.join(" ").trim()]; });
}

export default async function Page() {
  const s = await getSettings();
  const items = s.faq ? parse(s.faq) : DEFAULT;
  return (
    <InfoPage title="Frequently Asked Questions">
      {items.map(([q, a]) => <details key={q} className="border-b border-line py-3"><summary className="cursor-pointer font-display text-xl">{q}</summary><p className="mt-2 text-muted">{a}</p></details>)}
      <p className="pt-4">Still have a question? <Link href="/contact" className="underline">Contact us</Link> or message us on WhatsApp.</p>
    </InfoPage>
  );
}
