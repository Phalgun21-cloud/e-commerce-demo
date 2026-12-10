import type { Metadata } from "next";
import { EnquiryForm } from "@/components/EnquiryForm";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Contact us" };

export default async function Contact() {
  const s = await getSettings();
  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-4 py-12 sm:px-6 md:grid-cols-2">
      <div><h1 className="text-4xl sm:text-5xl">Contact us</h1>
        <p className="mt-4 text-muted">Questions about an order, a product or shipping? We usually reply within a working day.</p>
        <p className="mt-6 text-sm">{s.contact_email}<br />{s.contact_phone}</p></div>
      <EnquiryForm kind="contact" placeholder="How can we help?" />
    </div>
  );
}
