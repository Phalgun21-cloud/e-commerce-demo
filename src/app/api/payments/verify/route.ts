import { z } from "zod";
import { confirmPayment } from "@/server/orders";
import { bad, handleError, reqIp, sameOrigin } from "@/server/http";
import { rateLimit } from "@/server/util";

const schema = z.object({ gatewayOrderId: z.string().max(80), paymentId: z.string().max(80), signature: z.string().max(200) });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad("Blocked.", 403);
  if (!rateLimit(`verify:${reqIp(req)}`, 20, 10 * 60_000)) return bad("Too many attempts.", 429);
  try {
    const b = schema.parse(await req.json());
    const r = await confirmPayment(b.gatewayOrderId, b.paymentId, b.signature);
    if (!r.ok) return bad(r.reason === "expired" ? "This order expired before payment arrived. Support will refund you." : "Payment could not be verified.", r.reason === "invalid" ? 400 : 409);
    return Response.json({ number: r.number, token: r.token });
  } catch (e) { return handleError(e); }
}
