import { createOrder } from "@/server/orders";
import { currentUser } from "@/server/auth";
import { bad, handleError, reqIp, sameOrigin } from "@/server/http";
import { rateLimit } from "@/server/util";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad("Blocked.", 403);
  if (!rateLimit(`checkout:${reqIp(req)}`, 15, 10 * 60_000)) return bad("Too many attempts. Please wait a few minutes.", 429);
  try {
    const user = await currentUser();
    const r = await createOrder(await req.json(), user && user.role === "customer" ? user.id : null);
    return Response.json({
      number: r.number, token: r.token, method: r.method, total: r.total, duplicate: r.duplicate,
      gateway: r.gateway ? { orderId: r.gateway.id, mock: r.gateway.mock, keyId: r.gateway.keyId, amountPaise: r.gateway.amountPaise } : null,
    });
  } catch (e) { return handleError(e); }
}
