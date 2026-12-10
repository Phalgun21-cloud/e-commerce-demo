import crypto from "node:crypto";
import { safeEqual, randomToken } from "./util.ts";

const keyId = () => process.env.RAZORPAY_KEY_ID || "";
const keySecret = () => process.env.RAZORPAY_KEY_SECRET || "";
/** True only when real Razorpay (test or live) keys are configured. */
export const isGatewayLive = () => Boolean(keyId() && keySecret());
const MOCK_SECRET = process.env.MOCK_GATEWAY_SECRET || "demo-only-mock-secret";
const secret = () => (isGatewayLive() ? keySecret() : MOCK_SECRET);

export const signPayment = (orderId: string, paymentId: string) =>
  crypto.createHmac("sha256", secret()).update(`${orderId}|${paymentId}`).digest("hex");

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
  if (!orderId || !paymentId || !signature) return false;
  return safeEqual(signPayment(orderId, paymentId), signature);
}

export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const s = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!s || !signature) return false;
  const expected = crypto.createHmac("sha256", s).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

export interface GatewayOrder { id: string; mock: boolean; keyId: string; amountPaise: number }

export async function createGatewayOrder(amountRupees: number, receipt: string): Promise<GatewayOrder> {
  const amountPaise = amountRupees * 100;
  if (!isGatewayLive()) {
    return { id: "order_mock_" + randomToken(9), mock: true, keyId: "", amountPaise };
  }
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId()}:${keySecret()}`).toString("base64"),
    },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt }),
  });
  if (!res.ok) throw new Error("Gateway order creation failed");
  const j = (await res.json()) as { id: string };
  return { id: j.id, mock: false, keyId: keyId(), amountPaise };
}

/** Simulated payment, only available when no real keys are configured. */
export function simulatePayment(orderId: string) {
  if (isGatewayLive()) throw new Error("Simulated payments are disabled when Razorpay keys are set");
  const paymentId = "pay_mock_" + randomToken(9);
  return { paymentId, signature: signPayment(orderId, paymentId) };
}

export async function refundPayment(paymentId: string, amountRupees: number): Promise<{ ok: boolean; id: string }> {
  if (!isGatewayLive()) return { ok: true, id: "rfnd_mock_" + randomToken(6) };
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId()}:${keySecret()}`).toString("base64"),
    },
    body: JSON.stringify({ amount: amountRupees * 100 }),
  });
  if (!res.ok) return { ok: false, id: "" };
  const j = (await res.json()) as { id: string };
  return { ok: true, id: j.id };
}
