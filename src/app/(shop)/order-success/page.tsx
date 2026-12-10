import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { orderByNumberAndToken } from "@/server/orders";
import { getSettings } from "@/server/settings";
import { waLink } from "@/lib/wa";
import { Timeline } from "@/components/Timeline";
import { ClearCartOnMount } from "@/components/ClearCartOnMount";
import { Celebrate } from "@/components/Celebrate";
import { MessageCircle, PackageCheck } from "lucide-react";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const PAY: Record<string, string> = { paid: "Paid online", pending: "Awaiting payment", failed: "Payment failed", refunded: "Refunded", cod_pending: "Pay on delivery", cod_collected: "Paid (cash collected)", void: "Cancelled" };

export default async function OrderSuccess({ searchParams }: { searchParams: Promise<{ o?: string; t?: string }> }) {
  const { o = "", t = "" } = await searchParams;
  const d = await orderByNumberAndToken(o, t);
  if (!d) notFound();
  const { order, items, history } = d;
  const s = await getSettings();
  const addr = JSON.parse(order.address) as { line1: string; line2?: string; city: string; state: string; pin: string };
  const days = order.status === "cancelled" ? null : "4–7 working days";
  const msg = `Hi, my order ${order.number} (${inr(order.total)}). Please confirm the details.`;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <ClearCartOnMount />
      <div className="text-center">
        <Celebrate />
        <p className="eyebrow mt-6 text-accent-dark">Thank you, {order.name.split(" ")[0]}</p>
        <h1 className="t-section mt-2">Order {order.number}</h1>
        <p className="mx-auto mt-3 max-w-md text-muted">A confirmation will be sent to {order.email}. Keep this link to follow your order.</p>
      </div>
      <div className="mt-10 grid gap-6 rounded-md bg-paper p-6 text-sm shadow-card ring-1 ring-line/70 sm:grid-cols-3">
        <div><p className="label">Payment</p><p>{PAY[order.payment_status] || order.payment_status}</p></div>
        <div><p className="label">Status</p><p className="capitalize">{order.status}</p></div>
        <div><p className="label">Estimated delivery</p><p>{days ?? "—"}</p></div>
      </div>
      <h2 className="mt-8 text-2xl">Items</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line text-sm">{items.map((i) => <li key={i.id} className="flex justify-between py-3"><span>{i.name} <span className="text-muted">· {i.variant_label} × {i.qty}</span></span><span>{inr(i.unit_price * i.qty)}</span></li>)}</ul>
      <dl className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(order.subtotal)}</dd></div>
        {order.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{inr(order.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shipping ? inr(order.shipping) : "Free"}</dd></div>
        {order.cod_fee > 0 && <div className="flex justify-between"><dt>COD fee</dt><dd>{inr(order.cod_fee)}</dd></div>}
        <div className="flex justify-between border-t border-line pt-2 text-base font-medium"><dt>Total</dt><dd>{inr(order.total)}</dd></div>
      </dl>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 text-sm">
        <div><h2 className="text-2xl">Ship to</h2><p className="mt-2">{order.name}<br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}<br />{addr.city}, {addr.state} {addr.pin}<br />{order.phone}</p></div>
        <div><h2 className="text-2xl">Progress</h2><div className="mt-3"><Timeline history={history} />
          {order.status !== "cancelled" && order.status !== "delivered" && (
            <ol className="mt-4 space-y-3 border-l border-dashed border-line pl-5 text-muted" aria-label="Next steps">
              {["packed", "shipped", "delivered"].filter((st) => !history.some((h) => h.to_status === st)).map((st) => <li key={st} className="relative capitalize"><span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full border border-line bg-paper" />{st} <span className="normal-case">(next)</span></li>)}
            </ol>
          )}
        </div></div>
      </div>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/collections" className="btn btn-dark">Continue shopping</Link>
        <Link href={`/track-order?number=${encodeURIComponent(order.number)}`} className="btn btn-line"><PackageCheck size={15} /> Track order</Link>
        <a href={waLink(s.whatsapp_number, msg)} target="_blank" rel="noopener noreferrer" className="btn btn-line"><MessageCircle size={15} /> Message us on WhatsApp</a>
      </div>
    </div>
  );
}
