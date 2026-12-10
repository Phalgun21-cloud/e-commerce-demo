import { currentUser } from "@/server/auth";
import { all } from "@/server/db";

// Admin-only CSV export of newsletter subscribers.
export async function GET() {
  const u = await currentUser();
  if (!u || u.role !== "admin") return new Response("Not found", { status: 404 });
  const rows = await all<{ email: string; created_at: string }>("SELECT email, created_at FROM newsletter ORDER BY created_at DESC");
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = ["email,subscribed_at", ...rows.map((r) => `${esc(r.email)},${esc(r.created_at)}`)].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="adaa-newsletter.csv"', "Cache-Control": "no-store" } });
}
