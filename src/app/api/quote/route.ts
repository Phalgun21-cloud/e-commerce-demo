import { z } from "zod";
import { quoteCart } from "@/server/orders";
import { handleError } from "@/server/http";

const schema = z.object({
  items: z.array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(20) })).max(30),
  coupon: z.string().max(30).optional().default(""),
  method: z.enum(["online", "cod"]).default("online"),
  delivery: z.enum(["standard", "express"]).default("standard"),
});

export async function POST(req: Request) {
  try {
    const b = schema.parse(await req.json());
    return Response.json(await quoteCart(b.items, b.coupon, b.method, b.delivery));
  } catch (e) { return handleError(e); }
}
