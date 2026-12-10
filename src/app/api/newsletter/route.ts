import { z } from "zod";
import { run } from "@/server/db";
import { bad, handleError, reqIp, sameOrigin } from "@/server/http";
import { nowIso, rateLimit } from "@/server/util";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad("Blocked.", 403);
  if (!rateLimit(`news:${reqIp(req)}`, 5, 60 * 60_000)) return bad("Too many attempts.", 429);
  try {
    const b = z.object({ email: z.string().trim().toLowerCase().email().max(120), consent: z.literal(true, { message: "Please tick the consent box." }) }).parse(await req.json());
    await run("INSERT OR IGNORE INTO newsletter(email,created_at) VALUES(?,?)", b.email, nowIso());
    return Response.json({ ok: true });
  } catch (e) { return handleError(e); }
}
