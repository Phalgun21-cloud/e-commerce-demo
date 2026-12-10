import { all, one } from "./db.ts";

const NOT_LOST = "status NOT IN ('cancelled','returned')";

export async function overview(days: number) {
  const since = new Date(Date.now() - days * 86400_000).toISOString();
  const prevSince = new Date(Date.now() - 2 * days * 86400_000).toISOString();
  const t = (await one<{ orders: number; revenue: number }>(`SELECT COUNT(*) orders, COALESCE(SUM(total),0) revenue FROM orders WHERE ${NOT_LOST} AND created_at>=?`, since))!;
  // Same-length previous period, for trend arrows.
  const p = (await one<{ orders: number; revenue: number }>(`SELECT COUNT(*) orders, COALESCE(SUM(total),0) revenue FROM orders WHERE ${NOT_LOST} AND created_at>=? AND created_at<?`, prevSince, since))!;
  const prevDelivered = (await one<{ n: number }>("SELECT COUNT(*) n FROM orders WHERE status='delivered' AND created_at>=? AND created_at<?", prevSince, since))!.n;
  const toFulfil = (await one<{ n: number }>("SELECT COUNT(*) n FROM orders WHERE status IN ('pending','confirmed','processing','packed')"))!.n;
  const delivered = (await one<{ n: number }>("SELECT COUNT(*) n FROM orders WHERE status='delivered' AND created_at>=?", since))!.n;
  const customers = (await one<{ n: number }>("SELECT COUNT(*) n FROM users WHERE role='customer'"))!.n;
  const lowStock = await all<{ id: number; sku: string; name: string; label: string; stock: number; low_stock: number }>(
    `SELECT v.id, v.sku, p.name, v.label, v.stock, v.low_stock FROM variants v JOIN products p ON p.id=v.product_id
     WHERE p.archived=0 AND v.stock<=v.low_stock ORDER BY v.stock, p.name LIMIT 8`);

  const rows = await all<{ d: string; revenue: number; orders: number }>(
    `SELECT substr(created_at,1,10) d, SUM(total) revenue, COUNT(*) orders FROM orders WHERE ${NOT_LOST} AND created_at>=? GROUP BY d`, since);
  const map = new Map(rows.map((r) => [r.d, r]));
  const series: { d: string; revenue: number; orders: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    series.push({ d, revenue: map.get(d)?.revenue ?? 0, orders: map.get(d)?.orders ?? 0 });
  }
  const top = await all<{ name: string; qty: number }>(
    `SELECT oi.name, SUM(oi.qty) qty FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.${NOT_LOST} AND o.created_at>=? GROUP BY oi.product_id ORDER BY qty DESC LIMIT 6`, since);
  const cats = await all<{ name: string; revenue: number }>(
    `SELECT c.name, SUM(oi.unit_price*oi.qty) revenue FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN products p ON p.id=oi.product_id JOIN categories c ON c.id=p.category_id
     WHERE o.${NOT_LOST} AND o.created_at>=? GROUP BY c.id ORDER BY revenue DESC`, since);
  const recent = await all<{ id: number; number: string; name: string; total: number; status: string; created_at: string }>("SELECT id, number, name, total, status, created_at FROM orders ORDER BY id DESC LIMIT 6");
  const recentCustomers = await all<{ id: number; name: string; email: string; created_at: string }>("SELECT id, name, email, created_at FROM users WHERE role='customer' ORDER BY id DESC LIMIT 5");
  const cod = (await one<{ cod: number; online: number }>("SELECT SUM(payment_method='cod') cod, SUM(payment_method='online') online FROM orders WHERE created_at>=?", since))!;
  const prev = { orders: p.orders, revenue: p.revenue, aov: p.orders ? Math.round(p.revenue / p.orders) : 0, delivered: prevDelivered };
  return { orders: t.orders, revenue: t.revenue, aov: t.orders ? Math.round(t.revenue / t.orders) : 0, toFulfil, delivered, customers, lowStock, series, top, cats, recent, recentCustomers, cod: cod.cod ?? 0, online: cod.online ?? 0, prev };
}
