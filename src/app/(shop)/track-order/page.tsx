import type { Metadata } from "next";
import { trackOrder } from "@/server/orders";
import { clientIp } from "@/server/auth";
import { rateLimit } from "@/server/util";
import { Timeline } from "@/components/Timeline";

export const metadata: Metadata = { title: "Track your order" };

export default async function Track({ searchParams }: { searchParams: Promise<{ number?: string; contact?: string }> }) {
  const { number = "", contact = "" } = await searchParams;
  let result: Awaited<ReturnType<typeof trackOrder>> = null;
  let limited = false;
  const searched = Boolean(number && contact);
  if (searched) {
    if (!rateLimit(`track:${await clientIp()}`, 15, 10 * 60_000)) limited = true;
    else result = await trackOrder(number, contact);
  }
  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl sm:text-5xl">Track your order</h1>
      <form className="mt-8 space-y-4" method="get">
        <div><label className="label" htmlFor="number">Order number</label><input id="number" name="number" defaultValue={number} placeholder="AK-2026-000001" required className="field" /></div>
        <div><label className="label" htmlFor="contact">Email or mobile used at checkout</label><input id="contact" name="contact" defaultValue={contact} required className="field" /></div>
        <button className="btn btn-dark">Track</button>
      </form>
      {limited && <p role="alert" className="mt-6 text-sm text-accent-dark">Too many lookups. Please wait a few minutes.</p>}
      {searched && !limited && !result && <p role="alert" className="mt-6 text-sm text-accent-dark">We could not find an order with those details.</p>}
      {result && (
        <div className="mt-10">
          <p className="text-sm text-muted">Order {result.order.number}</p>
          <p className="font-display text-3xl capitalize">{result.order.status}</p>
          {result.order.tracking_awb && <p className="mt-2 text-sm">{result.order.tracking_courier} · AWB {result.order.tracking_awb}</p>}
          <div className="mt-6"><Timeline history={result.history} /></div>
        </div>
      )}
    </div>
  );
}
