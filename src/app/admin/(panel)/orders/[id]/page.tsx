import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/server/auth";
import { orderDetail, TRANSITIONS, type OrderStatus } from "@/server/orders";
import { waLink } from "@/lib/wa";
import { getSettings } from "@/server/settings";
import { Badge, Card, fdt, inr, td, th } from "@/components/AdminBits";
import { addNoteAction, refundAction, trackingAction, updateStatusAction } from "../../actions";

export const metadata = { title: "Order" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const u = await requireStaff();
  const d = await orderDetail(Number((await params).id));
  if (!d) notFound();
  const sp = await searchParams;
  const { order: o, items, history, notes } = d;
  const addr = JSON.parse(o.address) as { line1: string; line2?: string; city: string; state: string; pin: string };
  const next = TRANSITIONS[o.status as OrderStatus];
  const s = await getSettings();
  const msg = `Hi ${o.name.split(" ")[0]}, update on your order ${o.number}: it is now ${o.status}.${o.tracking_awb ? ` Tracking: ${o.tracking_courier} ${o.tracking_awb}.` : ""} Thank you for shopping with ${s.store_name}.`;
  const canRefund = u.role === "admin" && o.payment_method === "online" && o.payment_status === "paid" && ["cancelled", "returned"].includes(o.status);
  return (
    <div className="space-y-4">
      <div><Link href="/admin/orders" className="text-sm text-muted underline">← All orders</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="text-2xl">{o.number}</h1><Badge v={o.status} /><Badge v={o.payment_status} /><span className="ml-auto flex gap-2"><Link href={`/admin/orders/${o.id}/print?doc=slip`} target="_blank" className="btn btn-line">Packing slip</Link><Link href={`/admin/orders/${o.id}/print?doc=invoice`} target="_blank" className="btn btn-line">Invoice</Link></span></div>
        <p className="text-sm text-muted">Placed {fdt(o.created_at)} · {o.payment_method === "cod" ? "Cash on delivery" : "Online payment"}</p></div>
      
      
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card title="Items"><div className="overflow-x-auto"><table className="w-full"><thead><tr><th className={th}>Product</th><th className={th}>SKU</th><th className={th}>Qty</th><th className={th}>Price</th></tr></thead>
            <tbody className="divide-y divide-line">{items.map((i) => <tr key={i.id}><td className={td}>{i.name}<span className="block text-xs text-muted">{i.variant_label}</span></td><td className={td}>{i.sku}</td><td className={td}>{i.qty}</td><td className={td}>{inr(i.unit_price * i.qty)}</td></tr>)}</tbody></table></div>
            <dl className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt>Discount {o.coupon_code && `(${o.coupon_code})`}</dt><dd>−{inr(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Shipping</dt><dd>{inr(o.shipping)}</dd></div>
              {o.cod_fee > 0 && <div className="flex justify-between"><dt>COD fee</dt><dd>{inr(o.cod_fee)}</dd></div>}
              <div className="flex justify-between text-muted"><dt>GST included</dt><dd>{inr(o.tax)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
            </dl>
          </Card>
          <Card title="Status history"><ol className="relative space-y-4 border-l border-line pl-5 text-sm">{history.map((h, i) => <li key={i} className="relative flex justify-between gap-3"><span aria-hidden="true" className={`absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${i === history.length - 1 ? "bg-accent" : "bg-line"}`} /><span><Badge v={h.to_status} />{h.note && <span className="ml-2 text-muted">{h.note}</span>}</span><span className="text-right text-xs text-muted">{fdt(h.at)}<br />{h.actor}</span></li>)}</ol></Card>
          <Card title="Internal notes">
            <form action={addNoteAction} className="flex gap-2"><input type="hidden" name="orderId" value={o.id} /><input name="body" className="field" placeholder="Add a note visible only to staff" aria-label="Internal note" required /><button className="btn btn-dark">Add</button></form>
            <ul className="mt-3 divide-y divide-line text-sm">{notes.map((n, i) => <li key={i} className="py-2">{n.body}<span className="block text-xs text-muted">{n.author} · {fdt(n.at)}</span></li>)}{!notes.length && <li className="py-2 text-muted">No notes yet.</li>}</ul>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Update status">
            {next.length === 0 ? <p className="text-sm text-muted">This order is {o.status}. No further changes are possible.</p> : (
              <form action={updateStatusAction} className="space-y-3"><input type="hidden" name="orderId" value={o.id} />
                <div><label className="label" htmlFor="to">Move to</label><select id="to" name="to" className="field">{next.map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
                <div><label className="label" htmlFor="note">Note (optional)</label><input id="note" name="note" className="field" /></div>
                <button className="btn btn-dark w-full">Update</button><p className="text-xs text-muted">Cancelling returns stock automatically.</p></form>)}
          </Card>
          <Card title="Customer"><p className="text-sm">{o.name}<br />{o.email}<br />{o.phone}</p><p className="mt-3 text-sm"><span className="text-xs text-muted">Ship to</span><br />{addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}<br />{addr.city}, {addr.state} {addr.pin}</p>
            {(() => { const ox = o as unknown as { billing: string | null; delivery_method: string; is_demo: number }; const b = ox.billing ? JSON.parse(ox.billing) as { name: string; line1: string; line2?: string; city: string; state: string; pin: string } : null; return (<>
              <p className="mt-3 text-sm"><span className="text-xs text-muted">Bill to</span><br />{b ? <>{b.name}<br />{b.line1}{b.line2 ? `, ${b.line2}` : ""}<br />{b.city}, {b.state} {b.pin}</> : "Same as shipping"}</p>
              <p className="mt-3 text-sm"><span className="text-xs text-muted">Delivery</span><br /><span className="capitalize">{ox.delivery_method || "standard"}</span>{ox.is_demo ? <span className="ml-2 rounded-sm bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-900">Demo order</span> : null}</p>
            </>); })()}
            <a href={waLink("91" + o.phone, msg)} target="_blank" rel="noopener noreferrer" className="btn btn-line mt-4 w-full">Send update on WhatsApp</a>
            <p className="mt-1 text-xs text-muted">Opens WhatsApp with a ready message. It is not sent automatically.</p></Card>
          <Card title="Shipment">
            <form action={trackingAction} className="space-y-2"><input type="hidden" name="orderId" value={o.id} />
              <div><label className="label" htmlFor="courier">Courier</label><input id="courier" name="courier" defaultValue={o.tracking_courier ?? ""} className="field" /></div>
              <div><label className="label" htmlFor="awb">Tracking / AWB number</label><input id="awb" name="awb" defaultValue={o.tracking_awb ?? ""} className="field" /></div>
              <button className="btn btn-line w-full">Save tracking</button></form>
          </Card>
          <Card title="Payment"><dl className="space-y-1 text-sm"><div className="flex justify-between"><dt className="text-muted">Method</dt><dd>{o.payment_method}</dd></div><div className="flex justify-between"><dt className="text-muted">Status</dt><dd><Badge v={o.payment_status} /></dd></div>
            {o.gateway_order_id && <div className="flex justify-between gap-2"><dt className="text-muted">Gateway order</dt><dd className="truncate">{o.gateway_order_id}</dd></div>}
            {o.gateway_payment_id && <div className="flex justify-between gap-2"><dt className="text-muted">Payment ID</dt><dd className="truncate">{o.gateway_payment_id}</dd></div>}</dl>
            {canRefund && <form action={refundAction} className="mt-4"><input type="hidden" name="orderId" value={o.id} /><button className="btn btn-line w-full">Refund {inr(o.total)}</button></form>}
          </Card>
        </div>
      </div>
    </div>
  );
}
