import { z } from "zod";
import { run } from "@/server/db";
import { bad, handleError, reqIp, sameOrigin } from "@/server/http";
import { nowIso, rateLimit } from "@/server/util";

const schema = z.object({
  kind: z.enum(["custom", "contact"]),
  name: z.string().trim().min(2, "Please enter your name.").max(80),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number").optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email.").max(120).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Please add a few more details.").max(2000),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad("Blocked.", 403);
  if (!rateLimit(`enq:${reqIp(req)}`, 5, 60 * 60_000)) return bad("Too many messages. Please try later.", 429);
  try {
    const b = schema.parse(await req.json());
    if (!b.phone && !b.email) return bad("Please give a phone number or email so we can reply.");
    await run("INSERT INTO enquiries(kind,name,phone,email,message,status,created_at) VALUES(?,?,?,?,?,?,?)", b.kind, b.name, b.phone || null, b.email || null, b.message, "new", nowIso());
    return Response.json({ ok: true });
  } catch (e) { return handleError(e); }
}
