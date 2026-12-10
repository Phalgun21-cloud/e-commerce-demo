import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { Card, Empty, fdt } from "@/components/AdminBits";

export const metadata = { title: "Newsletter" };

export default async function Newsletter() {
  await requireStaff(["admin"]);
  const subs = await all<{ email: string; created_at: string }>("SELECT email, created_at FROM newsletter ORDER BY created_at DESC");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl">Newsletter subscribers</h1>
        <a href="/api/admin/newsletter" className="btn btn-line">Export CSV</a></div>
      <p className="text-sm text-muted">Subscribers who gave marketing consent through “Stay in Style”. Sending emails needs an email service (not connected in this demo).</p>
      <Card title={`${subs.length} subscribers`}>
        {!subs.length ? <Empty title="No subscribers yet" /> : <ul className="divide-y divide-line text-sm">{subs.map((s) => <li key={s.email} className="flex justify-between py-2"><span>{s.email}</span><span className="text-muted">{fdt(s.created_at)}</span></li>)}</ul>}
      </Card>
    </div>
  );
}
