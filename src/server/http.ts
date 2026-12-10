import { ZodError } from "zod";
import { CheckoutError } from "./orders.ts";

export const sameOrigin = (req: Request) => {
  const o = req.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host === req.headers.get("host"); } catch { return false; }
};
export const reqIp = (req: Request) => (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
export const bad = (error: string, status = 400) => Response.json({ error }, { status });

export function handleError(e: unknown): Response {
  if (e instanceof CheckoutError) return bad(e.message, e.status);
  if (e instanceof ZodError) return bad(e.issues[0]?.message || "Invalid input.");
  console.error(JSON.stringify({ level: "error", msg: "unhandled", err: e instanceof Error ? e.message : String(e) }));
  return bad("Something went wrong. Please try again.", 500);
}
