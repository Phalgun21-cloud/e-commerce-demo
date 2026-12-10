import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { getSettings } from "@/server/settings";
import { waLink } from "@/lib/wa";
import { Badge, Card, fdt } from "@/components/AdminBits";
import { enquiryStatusAction } from "../actions";

export const metadata = { title: "Enquiries" };

export default async function Enquiries() {
  await requireStaff();
  const s = await getSettings();
  const rows = await all<{ id: number; kind: string; name: string; phone: string | null; email: string | null; message: string; status: string; created_at: string }>("SELECT * FROM enquiries ORDER BY status='done', id DESC LIMIT 100");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl">Enquiries</h1>
      <p className="text-sm text-muted">Custom orders and contact messages from the storefront.</p>
      {!rows.length && <Card><p className="text-sm text-muted">No enquiries yet.</p></Card>}
      {rows.map((r) => (
        <Card key={r.id}>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{r.name} <span className="ml-2 text-xs uppercase text-muted">{r.kind === "custom" ? "Custom order" : "Contact"}</span></p><p className="text-xs text-muted">{fdt(r.created_at)} · {[r.phone, r.email].filter(Boolean).join(" · ")}</p></div><Badge v={r.status} /></div>
          <p className="mt-3 whitespace-pre-wrap text-sm">{r.message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {r.phone && <a href={waLink("91" + r.phone, `Hi ${r.name.split(" ")[0]}, thanks for contacting ${s.store_name}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-line">Reply on WhatsApp</a>}
            <form action={enquiryStatusAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={r.status === "done" ? "new" : "done"} /><button className="btn btn-line">{r.status === "done" ? "Reopen" : "Mark done"}</button></form>
          </div>
        </Card>
      ))}
    </div>
  );
}
