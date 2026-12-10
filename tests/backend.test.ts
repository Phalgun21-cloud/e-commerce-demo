import { test, before } from "node:test";
import assert from "node:assert/strict";

import os from "node:os";
import fs from "node:fs";
import path from "node:path";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "akdb-"));
process.env.DATABASE_SEED = "0"; // start empty, not from the demo snapshot
process.env.DATABASE_PATH = path.join(dir, "test.db"); // file DB: libSQL transactions need a real file
const { run, one, all } = await import("../src/server/db.ts");
const { SETTING_DEFAULTS } = await import("../src/server/settings.ts");
const orders = await import("../src/server/orders.ts");
const pay = await import("../src/server/payments.ts");
const { computeTotals, couponDiscount } = await import("../src/server/pricing.ts");

const now = new Date().toISOString();
let vA = 0, vLast = 0;

before(async () => {
  for (const [k, v] of Object.entries(SETTING_DEFAULTS)) await run("INSERT INTO settings(key,value) VALUES(?,?)", k, v);
  await run("UPDATE settings SET value='999' WHERE key='free_shipping_above'"); // fixtures below assume a ₹999 threshold
  await run("INSERT INTO categories(slug,name) VALUES('c','C')");
  const p = await run("INSERT INTO products(slug,name,category_id,price,gst_rate,created_at) VALUES('a','Alpha',1,500,12,?)", now);
  vA = (await run("INSERT INTO variants(sku,product_id,label,stock) VALUES('A1',?, 'One', 10)", p.id)).id;
  const q = await run("INSERT INTO products(slug,name,category_id,price,gst_rate,created_at) VALUES('b','Beta',1,1200,18,?)", now);
  vLast = (await run("INSERT INTO variants(sku,product_id,label,stock) VALUES('B1',?, 'One', 1)", q.id)).id;
  await run("INSERT INTO coupons(code,type,value,min_order,max_discount,expires_at,usage_limit,used,active) VALUES('TEN','percent',10,500,100,NULL,NULL,0,1)");
  await run("INSERT INTO coupons(code,type,value,min_order,active,expires_at) VALUES('OLD','fixed',50,0,1,'2020-01-01T00:00:00.000Z')");
});

const addr = { line1: "12 MG Road", city: "Pune", state: "Maharashtra", pin: "411004" };
const base = (items: { variantId: number; qty: number }[], extra: Record<string, unknown> = {}) => ({
  items, name: "Test User", email: "t@example.com", phone: "9876543210", address: addr, method: "cod", coupon: "",
  idemKey: "idem-" + Math.random().toString(36).slice(2, 12), ...extra,
});
const stock = async (id: number) => (await one<{ stock: number }>("SELECT stock FROM variants WHERE id=?", id))!.stock;

test("pricing: totals, GST portion, free shipping, coupon cap", () => {
  // express delivery is added on top of standard shipping
  assert.equal(computeTotals([{ unitPrice: 2000, qty: 1, gstRate: 18 }], 0, { freeAbove: 1999, flat: 79, codFee: 49, expressFee: 199 }, "online", "express").shipping, 199);
  assert.equal(computeTotals([{ unitPrice: 1000, qty: 1, gstRate: 5 }], 0, { freeAbove: 1999, flat: 79, codFee: 49, expressFee: 199 }, "online", "express").shipping, 278);
  const t = computeTotals([{ unitPrice: 500, qty: 2, gstRate: 12 }], 0, { freeAbove: 999, flat: 79, codFee: 49 }, "online");
  assert.equal(t.subtotal, 1000); assert.equal(t.shipping, 0); assert.equal(t.total, 1000); assert.equal(t.tax, 107);
  const t2 = computeTotals([{ unitPrice: 300, qty: 1, gstRate: 12 }], 0, { freeAbove: 999, flat: 79, codFee: 49 }, "cod");
  assert.equal(t2.total, 300 + 79 + 49);
  assert.equal(couponDiscount({ type: "percent", value: 10, minOrder: 0, maxDiscount: 100 }, 5000), 100);
  assert.equal(couponDiscount({ type: "fixed", value: 9999, minOrder: 0, maxDiscount: null }, 400), 400);
});

test("server ignores client-supplied totals and prices", async () => {
  const r = await orders.createOrder({ ...base([{ variantId: vA, qty: 2 }]), total: 1, price: 1 }, null);
  const o = (await one<{ total: number; subtotal: number }>("SELECT total, subtotal FROM orders WHERE id=?", r.orderId))!;
  assert.equal(o.subtotal, 1000);
  assert.equal(o.total, 1000 + 49); // COD fee, free shipping above threshold
});

test("idempotency: same key never creates two orders or double-decrements stock", async () => {
  const before = await stock(vA);
  const input = base([{ variantId: vA, qty: 1 }]);
  const [a, b] = await Promise.all([orders.createOrder(input, null), orders.createOrder(input, null)]);
  assert.equal(a.number, b.number);
  assert.equal(await stock(vA), before - 1);
  assert.equal((await all("SELECT 1 FROM orders WHERE idem_key=?", input.idemKey)).length, 1);
});

test("last unit can be bought exactly once", async () => {
  const results = await Promise.allSettled([
    orders.createOrder(base([{ variantId: vLast, qty: 1 }]), null),
    orders.createOrder(base([{ variantId: vLast, qty: 1 }]), null),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await stock(vLast), 0);
});

test("invalid coupons are rejected", async () => {
  await assert.rejects(orders.createOrder(base([{ variantId: vA, qty: 1 }], { coupon: "NOPE" }), null), /not valid/);
  await assert.rejects(orders.createOrder(base([{ variantId: vA, qty: 1 }], { coupon: "OLD" }), null), /expired/);
  const q = await orders.quoteCart([{ variantId: vA, qty: 2 }], "ten", "online");
  assert.equal(q.coupon?.discount, 100);
});

test("invalid input is rejected server-side", async () => {
  await assert.rejects(orders.createOrder(base([{ variantId: vA, qty: 1 }], { phone: "123" }), null));
  await assert.rejects(orders.createOrder(base([{ variantId: vA, qty: 1 }], { address: { ...addr, pin: "12" } }), null));
  await assert.rejects(orders.createOrder(base([{ variantId: vA, qty: 99 }]), null));
});

test("status transitions: invalid ones rejected, cancel restores stock exactly once", async () => {
  const s0 = await stock(vA);
  const r = await orders.createOrder(base([{ variantId: vA, qty: 3 }]), null);
  assert.equal(await stock(vA), s0 - 3);
  assert.equal((await orders.changeStatus(r.orderId, "delivered", "t")).ok, false);
  assert.equal((await orders.changeStatus(r.orderId, "confirmed", "t")).ok, true);
  assert.equal((await orders.changeStatus(r.orderId, "cancelled", "t")).ok, true);
  assert.equal(await stock(vA), s0);
  assert.equal((await orders.changeStatus(r.orderId, "cancelled", "t")).ok, false);
  assert.equal(await stock(vA), s0);
  assert.equal((await one<{ payment_status: string }>("SELECT payment_status FROM orders WHERE id=?", r.orderId))!.payment_status, "void");
  assert.equal((await all("SELECT 1 FROM order_history WHERE order_id=?", r.orderId)).length, 3);
});

test("payment: invalid signature rejected, valid accepted once, order confirmed", async () => {
  const r = await orders.createOrder(base([{ variantId: vA, qty: 1 }], { method: "online" }), null);
  assert.ok(r.gateway?.mock);
  const bad = await orders.confirmPayment(r.gateway!.id, "pay_x", "deadbeef");
  assert.deepEqual(bad, { ok: false, reason: "invalid" });
  assert.equal((await one<{ payment_status: string }>("SELECT payment_status FROM orders WHERE id=?", r.orderId))!.payment_status, "pending");
  const sim = pay.simulatePayment(r.gateway!.id);
  const good = await orders.confirmPayment(r.gateway!.id, sim.paymentId, sim.signature);
  assert.equal(good.ok, true);
  const o = (await one<{ payment_status: string; status: string }>("SELECT payment_status, status FROM orders WHERE id=?", r.orderId))!;
  assert.deepEqual([o.payment_status, o.status], ["paid", "confirmed"]);
  const again = await orders.confirmPayment(r.gateway!.id, sim.paymentId, sim.signature);
  assert.equal(again.ok && again.already, true);
});

test("unpaid online orders are released after the reservation window", async () => {
  const s0 = await stock(vA);
  const r = await orders.createOrder(base([{ variantId: vA, qty: 2 }], { method: "online" }), null);
  await run("UPDATE orders SET created_at=? WHERE id=?", new Date(Date.now() - 20 * 60_000).toISOString(), r.orderId);
  await orders.releaseExpired();
  assert.equal(await stock(vA), s0);
  assert.equal((await one<{ status: string }>("SELECT status FROM orders WHERE id=?", r.orderId))!.status, "cancelled");
});

test("stock adjustment cannot go negative", async () => {
  assert.equal((await orders.adjustStock(vA, -100000, "x", "t")).ok, false);
  assert.equal((await orders.adjustStock(vA, 5, "restock", "t")).ok, true);
});

test("order tracking requires matching contact", async () => {
  const r = await orders.createOrder(base([{ variantId: vA, qty: 1 }]), null);
  assert.equal(await orders.trackOrder(r.number, "wrong@example.com"), null);
  assert.ok(await orders.trackOrder(r.number, "T@example.com"));
  assert.ok(await orders.trackOrder(r.number, "+91 98765 43210"));
  assert.equal(await orders.orderByNumberAndToken(r.number, "bad-token"), null);
  assert.ok(await orders.orderByNumberAndToken(r.number, r.token));
});
