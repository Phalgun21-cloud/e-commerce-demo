import { z } from "zod";
import { all, one, run, tx } from "./db.ts";
import { getSettings, setSetting } from "./settings.ts";
import { computeTotals, couponDiscount } from "./pricing.ts";
import { checkPin } from "./shipping.ts";
import { createGatewayOrder, refundPayment, verifyPaymentSignature, type GatewayOrder } from "./payments.ts";
import { nowIso, randomToken } from "./util.ts";
import { getProductImages } from "./images.ts";
import { brand } from "../config/brand.ts";

export const STATUSES = ["pending", "confirmed", "processing", "packed", "shipped", "delivered", "cancelled", "returned"] as const;
export type OrderStatus = (typeof STATUSES)[number];

export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};
export const canTransition = (from: OrderStatus, to: OrderStatus) => TRANSITIONS[from]?.includes(to) ?? false;

export const RESERVATION_MINUTES = 15;

// ---------- coupons ----------
export type CouponResult =
  | { ok: true; code: string; discount: number }
  | { ok: false; error: string };

export async function validateCoupon(codeRaw: string | undefined, subtotal: number): Promise<CouponResult | null> {
  const code = (codeRaw || "").trim().toUpperCase();
  if (!code) return null;
  const c = await one<{
    code: string; type: "percent" | "fixed"; value: number; min_order: number; max_discount: number | null;
    expires_at: string | null; usage_limit: number | null; used: number; active: number;
  }>("SELECT * FROM coupons WHERE code=?", code);
  if (!c || !c.active) return { ok: false, error: "This coupon code is not valid." };
  if (c.expires_at && c.expires_at < nowIso()) return { ok: false, error: "This coupon has expired." };
  if (c.usage_limit != null && c.used >= c.usage_limit) return { ok: false, error: "This coupon has reached its usage limit." };
  if (subtotal < c.min_order) return { ok: false, error: `Add items worth ₹${c.min_order} or more to use this coupon.` };
  const discount = couponDiscount(
    { type: c.type, value: c.value, minOrder: c.min_order, maxDiscount: c.max_discount }, subtotal);
  return { ok: true, code: c.code, discount };
}

// ---------- quoting (used by cart and checkout, always server-side) ----------
export interface QuoteLine {
  variantId: number; productId: number; slug: string; name: string; variantLabel: string; colour: string; sku: string;
  qty: number; unitPrice: number; gstRate: number; stock: number; artHue: number; artKind: string;
  image: { src: string; alt: string; blur?: string } | null;
  /** Other sizes/colours of the same product, so the bag can switch variant. */
  options: { id: number; label: string; colour: string; stock: number }[];
}
export interface Quote {
  lines: QuoteLine[];
  issues: { variantId: number; message: string }[];
  coupon: { code: string; discount: number } | null;
  couponError: string | null;
  subtotal: number; discount: number; shipping: number; codFee: number; tax: number; total: number;
  freeShippingAbove: number;
  delivery: "standard" | "express"; expressFee: number;
}

export async function quoteCart(
  items: { variantId: number; qty: number }[],
  couponCode: string | undefined,
  method: "online" | "cod",
  delivery: "standard" | "express" = "standard",
): Promise<Quote> {
  const s = await getSettings();
  const merged = new Map<number, number>();
  for (const it of items) merged.set(it.variantId, Math.min(20, (merged.get(it.variantId) || 0) + it.qty));
  const lines: QuoteLine[] = [];
  const issues: Quote["issues"] = [];
  for (const [variantId, qty] of merged) {
    const r = await one<{
      vid: number; sku: string; label: string; colour: string; stock: number; pid: number; slug: string; name: string;
      price: number; gst_rate: number; art_hue: number; art_kind: string; images: string;
    }>(
      `SELECT v.id vid, v.sku, v.label, v.colour, v.stock, p.id pid, p.slug, p.name, p.price, p.gst_rate, p.art_hue, p.art_kind, p.images
       FROM variants v JOIN products p ON p.id=v.product_id WHERE v.id=? AND p.published=1 AND p.archived=0`, variantId);
    if (!r) { issues.push({ variantId, message: "This item is no longer available." }); continue; }
    if (r.stock <= 0) { issues.push({ variantId, message: `${r.name} (${r.label}) is out of stock.` }); continue; }
    let q = qty;
    if (q > r.stock) { issues.push({ variantId, message: `Only ${r.stock} left of ${r.name} (${r.label}).` }); q = r.stock; }
    lines.push({ variantId, productId: r.pid, slug: r.slug, name: r.name, variantLabel: r.label, colour: r.colour, sku: r.sku,
      qty: q, unitPrice: r.price, gstRate: r.gst_rate, stock: r.stock, artHue: r.art_hue, artKind: r.art_kind,
      image: (() => { const i = getProductImages(r.slug, r.images, r.name)[0]; return i ? { src: i.src, alt: i.alt, blur: i.blur } : null; })(),
      options: await all<{ id: number; label: string; colour: string; stock: number }>("SELECT id, label, colour, stock FROM variants WHERE product_id=? ORDER BY id", r.pid) });
  }
  const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.qty, 0);
  const cr = await validateCoupon(couponCode, subtotal);
  const discount = cr && cr.ok ? cr.discount : 0;
  const t = computeTotals(lines.map((l) => ({ unitPrice: l.unitPrice, qty: l.qty, gstRate: l.gstRate })), discount,
    { freeAbove: Number(s.free_shipping_above), flat: Number(s.flat_shipping), codFee: Number(s.cod_fee), expressFee: Number(s.express_fee || 0) }, method, delivery);
  return {
    lines, issues,
    coupon: cr && cr.ok ? { code: cr.code, discount: cr.discount } : null,
    couponError: cr && !cr.ok ? cr.error : null,
    ...t, freeShippingAbove: Number(s.free_shipping_above), delivery, expressFee: Number(s.express_fee || 0),
  };
}

// ---------- checkout ----------
export const checkoutSchema = z.object({
  items: z.array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(20) })).min(1).max(30),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number"),
  address: z.object({
    line1: z.string().trim().min(3).max(150),
    line2: z.string().trim().max(150).optional().default(""),
    city: z.string().trim().min(2).max(60),
    state: z.string().trim().min(2).max(60),
    pin: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code"),
  }),
  method: z.enum(["online", "cod"]),
  delivery: z.enum(["standard", "express"]).default("standard"),
  billing: z.object({
    name: z.string().trim().min(2).max(80),
    line1: z.string().trim().min(3).max(150), line2: z.string().trim().max(150).optional().default(""),
    city: z.string().trim().min(2).max(60), state: z.string().trim().min(2).max(60),
    pin: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit billing PIN code"),
  }).nullable().optional().default(null),
  coupon: z.string().trim().max(30).optional().default(""),
  idemKey: z.string().min(8).max(80),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export class CheckoutError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

export interface CheckoutResult {
  orderId: number; number: string; token: string; method: "online" | "cod"; total: number; gateway: GatewayOrder | null; duplicate: boolean;
}

async function nextOrderNumber(): Promise<string> {
  const cur = Number((await one<{ value: string }>("SELECT value FROM settings WHERE key='order_seq'"))?.value ?? 0) + 1;
  await setSetting("order_seq", String(cur));
  return `${brand.orderPrefix}-${new Date().getFullYear()}-${String(cur).padStart(6, "0")}`;
}

async function existingByIdem(idemKey: string): Promise<CheckoutResult | null> {
  const o = await one<{ id: number; number: string; access_token: string; payment_method: "online" | "cod"; total: number; gateway_order_id: string | null; payment_status: string }>(
    "SELECT id, number, access_token, payment_method, total, gateway_order_id, payment_status FROM orders WHERE idem_key=?", idemKey);
  if (!o) return null;
  return {
    orderId: o.id, number: o.number, token: o.access_token, method: o.payment_method, total: o.total, duplicate: true,
    gateway: o.payment_method === "online" && o.payment_status === "pending" && o.gateway_order_id
      ? { id: o.gateway_order_id, mock: o.gateway_order_id.startsWith("order_mock_"), keyId: process.env.RAZORPAY_KEY_ID || "", amountPaise: o.total * 100 }
      : null,
  };
}

export async function createOrder(raw: unknown, userId: number | null): Promise<CheckoutResult> {
  const input = checkoutSchema.parse(raw);
  await releaseExpired();
  const dup = await existingByIdem(input.idemKey);
  if (dup) return dup;

  const s = await getSettings();
  const pin = checkPin(input.address.pin);
  if (!pin.serviceable) throw new CheckoutError(pin.message);
  if (input.method === "cod") {
    if (s.cod_enabled !== "1") throw new CheckoutError("Cash on delivery is not available.");
    if (!pin.codAvailable) throw new CheckoutError("Cash on delivery is not available for this PIN code.");
  } else if (s.online_enabled !== "1") {
    throw new CheckoutError("Online payment is currently unavailable.");
  }

  const q = await quoteCart(input.items, input.coupon, input.method, input.delivery);
  if (q.issues.length) throw new CheckoutError(q.issues[0].message, 409);
  if (!q.lines.length) throw new CheckoutError("Your cart is empty.");
  if (input.coupon && q.couponError) throw new CheckoutError(q.couponError);
  if (input.method === "cod" && q.total > Number(s.cod_max_order)) {
    throw new CheckoutError(`Cash on delivery is available up to ₹${s.cod_max_order}. Please pay online.`);
  }

  const token = randomToken(24);
  let result: CheckoutResult;
  try {
    result = await tx(async () => {
      // Atomic stock guard: the UPDATE only succeeds if enough stock remains.
      for (const l of q.lines) {
        const r = await run("UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?", l.qty, l.variantId, l.qty);
        if (r.changes !== 1) throw new CheckoutError(`Sorry, ${l.name} (${l.variantLabel}) just sold out.`, 409);
      }
      if (q.coupon) {
        const r = await run("UPDATE coupons SET used = used + 1 WHERE code=? AND active=1 AND (usage_limit IS NULL OR used < usage_limit)", q.coupon.code);
        if (r.changes !== 1) throw new CheckoutError("This coupon has reached its usage limit.");
      }
      const number = await nextOrderNumber();
      const now = nowIso();
      const o = await run(
        `INSERT INTO orders(number,user_id,email,name,phone,address,subtotal,discount,shipping,cod_fee,tax,total,
           payment_method,payment_status,status,coupon_code,idem_key,access_token,created_at,updated_at,billing,delivery_method)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        number, userId, input.email, input.name, input.phone, JSON.stringify(input.address),
        q.subtotal, q.discount, q.shipping, q.codFee, q.tax, q.total,
        input.method, input.method === "cod" ? "cod_pending" : "pending", "pending",
        q.coupon?.code ?? null, input.idemKey, token, now, now, input.billing ? JSON.stringify(input.billing) : null, input.delivery);
      for (const l of q.lines) {
        await run(`INSERT INTO order_items(order_id,variant_id,product_id,name,variant_label,sku,qty,unit_price,gst_rate) VALUES(?,?,?,?,?,?,?,?,?)`,
          o.id, l.variantId, l.productId, l.name, l.variantLabel, l.sku, l.qty, l.unitPrice, l.gstRate);
        await run(`INSERT INTO inventory_tx(variant_id,delta,reason,ref,actor,at) VALUES(?,?,?,?,?,?)`,
          l.variantId, -l.qty, "order_placed", number, "system", now);
      }
      await run(`INSERT INTO order_history(order_id,from_status,to_status,actor,note,at) VALUES(?,?,?,?,?,?)`,
        o.id, null, "pending", "customer", input.method === "cod" ? "Order placed (COD)" : "Order placed, awaiting payment", now);
      return { orderId: o.id, number, token, method: input.method, total: q.total, gateway: null, duplicate: false };
    });
  } catch (e) {
    // A concurrent request with the same idempotency key may have won the race.
    if (e instanceof Error && /UNIQUE constraint failed: orders.idem_key/.test(e.message)) {
      const again = await existingByIdem(input.idemKey);
      if (again) return again;
    }
    throw e;
  }

  if (input.method === "online") {
    try {
      const g = await createGatewayOrder(result.total, result.number);
      await run("UPDATE orders SET gateway_order_id=? WHERE id=?", g.id, result.orderId);
      result.gateway = g;
    } catch {
      await changeStatus(result.orderId, "cancelled", "system", "Payment gateway unavailable");
      throw new CheckoutError("Payment gateway is unavailable. Please try again or choose cash on delivery.", 502);
    }
  }
  return result;
}

// ---------- payments ----------
export type PayResult = { ok: true; number: string; token: string; already?: boolean } | { ok: false; reason: "invalid" | "expired" | "notfound" };

export async function confirmPayment(gatewayOrderId: string, paymentId: string, signature: string | null): Promise<PayResult> {
  // signature === null means the caller already verified a webhook signature.
  if (signature !== null && !verifyPaymentSignature(gatewayOrderId, paymentId, signature)) return { ok: false, reason: "invalid" };
  const o = await one<{ id: number; number: string; access_token: string; status: OrderStatus; payment_status: string }>(
    "SELECT id, number, access_token, status, payment_status FROM orders WHERE gateway_order_id=?", gatewayOrderId);
  if (!o) return { ok: false, reason: "notfound" };
  if (o.payment_status === "paid") return { ok: true, number: o.number, token: o.access_token, already: true };
  const now = nowIso();
  if (o.status === "cancelled") {
    await tx(async () => {
      await run("UPDATE orders SET payment_status='paid', gateway_payment_id=?, updated_at=? WHERE id=?", paymentId, now, o.id);
      await run("INSERT INTO order_notes(order_id,author,body,at) VALUES(?,?,?,?)", o.id, "system",
        "Payment received after the order was cancelled/expired. Refund required.", now);
    });
    return { ok: false, reason: "expired" };
  }
  await tx(async () => {
    await run("UPDATE orders SET payment_status='paid', gateway_payment_id=?, status='confirmed', updated_at=? WHERE id=? AND payment_status<>'paid'", paymentId, now, o.id);
    await run("INSERT INTO order_history(order_id,from_status,to_status,actor,note,at) VALUES(?,?,?,?,?,?)",
      o.id, o.status, "confirmed", "system", "Payment verified", now);
  });
  return { ok: true, number: o.number, token: o.access_token };
}

export async function markPaymentFailed(gatewayOrderId: string) {
  await run("UPDATE orders SET payment_status='failed', updated_at=? WHERE gateway_order_id=? AND payment_status='pending'", nowIso(), gatewayOrderId);
}

// ---------- reservation expiry ----------
export async function releaseExpired() {
  const cutoff = new Date(Date.now() - RESERVATION_MINUTES * 60_000).toISOString();
  const stale = await all<{ id: number }>(
    "SELECT id FROM orders WHERE payment_method='online' AND payment_status IN ('pending','failed') AND status='pending' AND created_at < ?", cutoff);
  for (const o of stale) await changeStatus(o.id, "cancelled", "system", "Payment not completed in time");
}

// ---------- status changes ----------
async function restoreStock(orderId: number, number: string, reason: string, actor: string) {
  const o = await one<{ stock_restored: number; coupon_code: string | null }>("SELECT stock_restored, coupon_code FROM orders WHERE id=?", orderId);
  if (!o || o.stock_restored) return;
  const items = await all<{ variant_id: number; qty: number }>("SELECT variant_id, qty FROM order_items WHERE order_id=?", orderId);
  const now = nowIso();
  for (const it of items) {
    await run("UPDATE variants SET stock = stock + ? WHERE id=?", it.qty, it.variant_id);
    await run("INSERT INTO inventory_tx(variant_id,delta,reason,ref,actor,at) VALUES(?,?,?,?,?,?)", it.variant_id, it.qty, reason, number, actor, now);
  }
  if (o.coupon_code) await run("UPDATE coupons SET used = MAX(0, used - 1) WHERE code=?", o.coupon_code);
  await run("UPDATE orders SET stock_restored=1 WHERE id=?", orderId);
}

export type ChangeResult = { ok: true } | { ok: false; error: string };

export async function changeStatus(orderId: number, to: OrderStatus, actor: string, note?: string): Promise<ChangeResult> {
  return await tx(async () => {
    const o = await one<{ id: number; number: string; status: OrderStatus; payment_status: string; payment_method: string }>(
      "SELECT id, number, status, payment_status, payment_method FROM orders WHERE id=?", orderId);
    if (!o) return { ok: false, error: "Order not found." };
    if (!(STATUSES as readonly string[]).includes(to)) return { ok: false, error: "Unknown status." };
    if (!canTransition(o.status, to)) return { ok: false, error: `Cannot move an order from ${o.status} to ${to}.` };
    const now = nowIso();
    let payment = o.payment_status;
    if (to === "cancelled" || to === "returned") {
      await restoreStock(o.id, o.number, to === "cancelled" ? "order_cancelled" : "order_returned", actor);
      if (to === "cancelled") {
        if (o.payment_method === "cod") payment = "void";
        else if (o.payment_status === "pending") payment = "failed";
      }
    }
    if (to === "delivered" && o.payment_status === "cod_pending") payment = "cod_collected";
    await run("UPDATE orders SET status=?, payment_status=?, updated_at=? WHERE id=?", to, payment, now, o.id);
    await run("INSERT INTO order_history(order_id,from_status,to_status,actor,note,at) VALUES(?,?,?,?,?,?)", o.id, o.status, to, actor, note ?? null, now);
    return { ok: true };
  });
}

export async function refundOrder(orderId: number, actor: string): Promise<ChangeResult> {
  const o = await one<{ id: number; total: number; payment_status: string; payment_method: string; gateway_payment_id: string | null; status: OrderStatus }>(
    "SELECT id, total, payment_status, payment_method, gateway_payment_id, status FROM orders WHERE id=?", orderId);
  if (!o) return { ok: false, error: "Order not found." };
  if (o.payment_method !== "online" || o.payment_status !== "paid" || !o.gateway_payment_id) return { ok: false, error: "Only paid online orders can be refunded." };
  if (o.status !== "cancelled" && o.status !== "returned") return { ok: false, error: "Cancel or return the order before refunding." };
  const r = await refundPayment(o.gateway_payment_id, o.total);
  if (!r.ok) return { ok: false, error: "The gateway rejected the refund. Try again from the Razorpay dashboard." };
  const now = nowIso();
  await run("UPDATE orders SET payment_status='refunded', updated_at=? WHERE id=?", now, o.id);
  await run("INSERT INTO order_notes(order_id,author,body,at) VALUES(?,?,?,?)", o.id, actor, `Refund of ₹${o.total} issued (${r.id}).`, now);
  return { ok: true };
}

export async function addNote(orderId: number, author: string, body: string) {
  const b = body.trim().slice(0, 1000);
  if (!b) return;
  await run("INSERT INTO order_notes(order_id,author,body,at) VALUES(?,?,?,?)", orderId, author, b, nowIso());
}

export async function setTracking(orderId: number, courier: string, awb: string) {
  await run("UPDATE orders SET tracking_courier=?, tracking_awb=?, updated_at=? WHERE id=?", courier.trim().slice(0, 40), awb.trim().slice(0, 40), nowIso(), orderId);
}

export async function adjustStock(variantId: number, delta: number, reason: string, actor: string): Promise<ChangeResult> {
  if (!Number.isInteger(delta) || delta === 0) return { ok: false, error: "Enter a non-zero whole number." };
  return await tx(async () => {
    const r = await run("UPDATE variants SET stock = stock + ? WHERE id=? AND stock + ? >= 0", delta, variantId, delta);
    if (r.changes !== 1) return { ok: false, error: "Stock cannot go below zero." };
    await run("INSERT INTO inventory_tx(variant_id,delta,reason,ref,actor,at) VALUES(?,?,?,?,?,?)", variantId, delta, reason.trim().slice(0, 80) || "manual_adjustment", null, actor, nowIso());
    return { ok: true };
  });
}

// ---------- reads ----------
export interface OrderRow {
  id: number; number: string; user_id: number | null; email: string; name: string; phone: string; address: string;
  subtotal: number; discount: number; shipping: number; cod_fee: number; tax: number; total: number;
  payment_method: "online" | "cod"; payment_status: string; status: OrderStatus; coupon_code: string | null;
  gateway_order_id: string | null; gateway_payment_id: string | null; access_token: string; tracking_courier: string | null; tracking_awb: string | null;
  created_at: string; updated_at: string;
}
export interface OrderItemRow { id: number; name: string; variant_label: string; sku: string; qty: number; unit_price: number; product_id: number }

export async function orderDetail(id: number) {
  const order = await one<OrderRow>("SELECT * FROM orders WHERE id=?", id);
  if (!order) return null;
  return {
    order,
    items: await all<OrderItemRow>("SELECT * FROM order_items WHERE order_id=?", id),
    history: await all<{ from_status: string | null; to_status: string; actor: string; note: string | null; at: string }>("SELECT * FROM order_history WHERE order_id=? ORDER BY id", id),
    notes: await all<{ author: string; body: string; at: string }>("SELECT * FROM order_notes WHERE order_id=? ORDER BY id DESC", id),
  };
}

export async function orderByNumberAndToken(number: string, token: string) {
  const o = await one<{ id: number; access_token: string }>("SELECT id, access_token FROM orders WHERE number=?", number);
  if (!o || !token || o.access_token !== token) return null;
  return orderDetail(o.id);
}

export async function trackOrder(number: string, contact: string) {
  const o = await one<{ id: number; phone: string; email: string }>("SELECT id, phone, email FROM orders WHERE number=?", number.trim().toUpperCase());
  const c = contact.trim().toLowerCase();
  if (!o) return null;
  const digits = c.replace(/\D/g, "").slice(-10);
  if (c !== o.email.toLowerCase() && !(digits.length === 10 && digits === o.phone)) return null;
  return orderDetail(o.id);
}
