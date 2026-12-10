import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/server/auth";
import { orderDetail } from "@/server/orders";
import { getSettings } from "@/server/settings";
import { PrintButton } from "@/components/PrintButton";
import { fdate, inr } from "@/components/AdminBits";

export const metadata = { title: "Print" };

/** Printable packing slip or GST-style tax invoice (demo). Uses the print stylesheet in globals.css. */
export default async function PrintDoc({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ doc?: string }> }) {
  await requireStaff();
  const d = await orderDetail(Number((await params).id));
  if (!d) notFound();
  const invoice = (await searchParams).doc === "invoice";
  const { order: o, items } = d;
  const s = await getSettings();
  const addr = JSON.parse(o.address) as { line1: string; line2?: string; city: string; state: string; pin: string };
  // GST is included in prices. Split per line by its rate; intra-state shown as CGST+SGST halves (demo assumption).
  const lines = items.map((i) => {
    const gross = i.unit_price * i.qty;
    const rate = (i as unknown as { gst_rate: number }).gst_rate ?? 18;
    const taxable = Math.round((gross * 100) / (100 + rate));
    return { ...i, gross, rate, taxable, tax: gross - taxable };
  });
  const taxable = lines.reduce((a, l) => a + l.taxable, 0), tax = lines.reduce((a, l) => a + l.tax, 0);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex items-center justify-between gap-3">
        <Link href={`/admin/orders/${o.id}`} className="text-sm text-muted underline">← Back to order</Link>
        <div className="flex gap-2">
          <Link href={`?doc=${invoice ? "slip" : "invoice"}`} className="btn btn-line">{invoice ? "Packing slip" : "Invoice"}</Link>
          <PrintButton />
        </div>
      </div>
      <article className="print-sheet rounded-md border border-line bg-white p-8 text-sm shadow-card">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="text-lg font-semibold tracking-[0.18em]">{s.store_name}</p>
            <p className="mt-1 text-xs text-muted">{s.contact_email} · {s.contact_phone}</p>
            {invoice && <p className="text-xs text-muted">GSTIN: {s.gstin || "Not set (add in Settings)"}</p>}
          </div>
          <div className="text-right">
            <p className="text-xl font-semibold">{invoice ? "Tax invoice" : "Packing slip"}</p>
            <p className="text-xs text-muted">{o.number} · {fdate(o.created_at)}</p>
            <p className="mt-1 inline-block rounded-sm bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">Demo document</p>
          </div>
        </header>
        <section className="grid gap-6 py-5 sm:grid-cols-2">
          <div><p className="text-xs uppercase tracking-wider text-muted">Ship to</p><p className="mt-1">{o.name}<br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}<br />{addr.city}, {addr.state} {addr.pin}<br />{o.phone}</p></div>
          <div><p className="text-xs uppercase tracking-wider text-muted">Order</p><p className="mt-1">Payment: {o.payment_method === "cod" ? "Cash on delivery" : "Online"} ({o.payment_status.replace("_", " ")})<br />Status: {o.status}{o.tracking_awb ? <><br />Tracking: {o.tracking_courier} {o.tracking_awb}</> : null}</p></div>
        </section>
        <table className="w-full border-t border-line">
          <thead><tr className="text-left text-xs text-muted"><th className="py-2">Item</th><th className="py-2">SKU</th><th className="py-2 text-right">Qty</th>{invoice && <><th className="py-2 text-right">Taxable</th><th className="py-2 text-right">GST</th><th className="py-2 text-right">Amount</th></>}{!invoice && <th className="py-2 text-right">Packed</th>}</tr></thead>
          <tbody className="divide-y divide-line">
            {lines.map((l) => (
              <tr key={l.id}><td className="py-2">{l.name}<span className="block text-xs text-muted">{l.variant_label}</span></td><td className="py-2">{l.sku}</td><td className="py-2 text-right">{l.qty}</td>
                {invoice ? <><td className="py-2 text-right">{inr(l.taxable)}</td><td className="py-2 text-right">{l.rate}% · {inr(l.tax)}</td><td className="py-2 text-right">{inr(l.gross)}</td></> : <td className="py-2 text-right"><span className="inline-block h-4 w-4 border border-ink" aria-label="checkbox" /></td>}</tr>
            ))}
          </tbody>
        </table>
        {invoice ? (
          <dl className="ml-auto mt-4 w-full max-w-xs space-y-1">
            <div className="flex justify-between"><dt>Taxable value</dt><dd>{inr(taxable)}</dd></div>
            <div className="flex justify-between"><dt>CGST</dt><dd>{inr(tax / 2)}</dd></div>
            <div className="flex justify-between"><dt>SGST</dt><dd>{inr(tax / 2)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{inr(o.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{inr(o.shipping)}</dd></div>
            {o.cod_fee > 0 && <div className="flex justify-between"><dt>COD fee</dt><dd>{inr(o.cod_fee)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
          </dl>
        ) : <p className="mt-6 text-xs text-muted">Packed by: ____________________ · Checked by: ____________________</p>}
        <footer className="mt-8 border-t border-line pt-4 text-[11px] text-muted">
          {invoice ? "Demo invoice for a fictional store. Tax split assumes an intra-state sale; a real GST invoice needs the seller's GSTIN, HSN codes and place of supply, reviewed by an accountant." : "Thank you for your order. Questions? Message us on WhatsApp."}
        </footer>
      </article>
    </div>
  );
}
