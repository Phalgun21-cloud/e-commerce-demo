// Pure pricing logic, unit-tested. All amounts are whole rupees, prices are GST-inclusive.
export interface PricedLine { unitPrice: number; qty: number; gstRate: number }
export interface CouponRule {
  type: "percent" | "fixed"; value: number; minOrder: number; maxDiscount: number | null;
}
export interface ShippingRule { freeAbove: number; flat: number; codFee: number; expressFee?: number }
export type Delivery = "standard" | "express";

export function couponDiscount(c: CouponRule, subtotal: number): number {
  if (subtotal < c.minOrder) return 0;
  let d = c.type === "percent" ? Math.floor((subtotal * c.value) / 100) : c.value;
  if (c.maxDiscount != null) d = Math.min(d, c.maxDiscount);
  return Math.max(0, Math.min(d, subtotal));
}

export function computeTotals(
  lines: PricedLine[],
  discount: number,
  rule: ShippingRule,
  method: "online" | "cod",
  delivery: Delivery = "standard",
) {
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const afterDiscount = Math.max(0, subtotal - discount);
  const standard = afterDiscount === 0 || afterDiscount >= rule.freeAbove ? 0 : rule.flat;
  // Express is an upgrade charged on top of standard delivery (standard may be free).
  const shipping = standard + (delivery === "express" && afterDiscount > 0 ? rule.expressFee ?? 0 : 0);
  const codFee = method === "cod" ? rule.codFee : 0;
  // GST included in price: portion = gross * rate / (100 + rate), discount spread proportionally
  let tax = 0;
  if (subtotal > 0) {
    for (const l of lines) {
      const gross = l.unitPrice * l.qty;
      const net = gross - (discount * gross) / subtotal;
      tax += (net * l.gstRate) / (100 + l.gstRate);
    }
  }
  const total = afterDiscount + shipping + codFee;
  return { subtotal, discount, shipping, codFee, tax: Math.round(tax), total };
}
