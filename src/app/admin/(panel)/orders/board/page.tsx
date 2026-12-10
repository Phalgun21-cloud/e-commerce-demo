import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { all } from "@/server/db";
import { releaseExpired, TRANSITIONS } from "@/server/orders";
import { FulfilmentBoard, type BoardOrder } from "@/components/FulfilmentBoard";

export const metadata = { title: "Fulfilment board" };
const COLUMNS = ["pending", "confirmed", "processing", "packed", "shipped"] as const;

export default async function Board() {
  await requireStaff();
  await releaseExpired();
  const rows = await all<BoardOrder>(
    `SELECT o.id, o.number, o.name, o.total, o.status, o.payment_method, o.payment_status, o.created_at,
       (SELECT COALESCE(SUM(qty),0) FROM order_items WHERE order_id=o.id) AS items
     FROM orders o WHERE o.status IN (${COLUMNS.map(() => "?").join(",")}) ORDER BY o.created_at ASC LIMIT 200`, ...COLUMNS);
  const allowed = Object.fromEntries(COLUMNS.map((c) => [c, TRANSITIONS[c].filter((t) => (COLUMNS as readonly string[]).includes(t))]));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl">Fulfilment board</h1><p className="text-sm text-muted">Drag a card to the next column, or use its “Move to” button. Only valid next steps are allowed; cancelling stays on the order page.</p></div>
        <Link href="/admin/orders" className="btn btn-line">Table view</Link>
      </div>
      <FulfilmentBoard initial={rows} columns={[...COLUMNS]} allowed={allowed} />
    </div>
  );
}
