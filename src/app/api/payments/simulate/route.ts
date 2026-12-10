import { z } from "zod";
import { confirmPayment, markPaymentFailed } from "@/server/orders";
import { isGatewayLive, simulatePayment } from "@/server/payments";
import { bad, handleError, reqIp, sameOrigin } from "@/server/http";
import { rateLimit } from "@/server/util";

// Demo-only gateway. Disabled automatically when real Razorpay keys are configured.
const schema = z.object({ gatewayOrderId: z.string().startsWith("order_mock_").max(80), outcome: z.enum(["success", "failure"]) });

export async function POST(req: Request) {
  if (isGatewayLive()) return bad("Not available.", 404);
  if (!sameOrigin(req)) return bad("Blocked.", 403);
  if (!rateLimit(`sim:${reqIp(req)}`, 20, 10 * 60_000)) return bad("Too many attempts.", 429);
  try {
    const b = schema.parse(await req.json());
    if (b.outcome === "failure") { await markPaymentFailed(b.gatewayOrderId); return Response.json({ ok: false }); }
    const p = simulatePayment(b.gatewayOrderId);
    const r = await confirmPayment(b.gatewayOrderId, p.paymentId, p.signature);
    if (!r.ok) return bad("Payment could not be completed.", 409);
    return Response.json({ ok: true, number: r.number, token: r.token });
  } catch (e) { return handleError(e); }
}
