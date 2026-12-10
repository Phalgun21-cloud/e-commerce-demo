import { confirmPayment, markPaymentFailed } from "@/server/orders";
import { verifyWebhookSignature } from "@/server/payments";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") || "")) return new Response("invalid signature", { status: 400 });
  try {
    const ev = JSON.parse(raw) as { event: string; payload?: { payment?: { entity?: { id: string; order_id: string } } } };
    const p = ev.payload?.payment?.entity;
    if (p && (ev.event === "payment.captured" || ev.event === "order.paid")) await confirmPayment(p.order_id, p.id, null);
    if (p && ev.event === "payment.failed") await markPaymentFailed(p.order_id);
  } catch { /* acknowledge anyway so the gateway does not retry malformed events forever */ }
  return new Response("ok");
}
