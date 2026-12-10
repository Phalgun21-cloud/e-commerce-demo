"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Lock, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { inr } from "@/components/swatch";
import { useCart } from "@/components/CartProvider";
import { useQuote } from "@/components/useQuote";
import { OrderSummary } from "@/components/OrderSummary";

declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void } } }
const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Other"];
type Pending = { number: string; token: string; gatewayOrderId: string; total: number; mock: boolean };

export function CheckoutClient({ codEnabled, onlineEnabled, codMax, live, deliveryInfo }: { codEnabled: boolean; onlineEnabled: boolean; codMax: number; live: boolean; deliveryInfo: { standard: string; express: string; expressFee: number } }) {
  const { items, clear, ready } = useCart();
  const router = useRouter();
  const sp = useSearchParams();
  const [method, setMethod] = useState<"online" | "cod">(onlineEnabled ? "online" : "cod");
  const [code, setCode] = useState(sp.get("coupon") || "");
  const [applied, setApplied] = useState(sp.get("coupon") || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [pin, setPin] = useState("");
  const [pinNote, setPinNote] = useState<{ text: string; cod: boolean; ok: boolean } | null>(null);
  const [delivery, setDelivery] = useState<"standard" | "express">("standard");
  const [sameBilling, setSameBilling] = useState(true);
  const { quote } = useQuote(items, applied, method, delivery);
  const formRef = useRef<HTMLFormElement>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [done, setDone] = useState({ details: false, delivery: false });
  const [showLines, setShowLines] = useState(false);
  // Inline validation: message on blur, cleared as soon as the field becomes valid.
  const MSG: Record<string, string> = { name: "Please enter your full name.", email: "Enter a valid email address.", phone: "Enter a 10-digit Indian mobile number.", line1: "Enter your street address.", pin: "Enter a 6-digit PIN code.", city: "Enter your city.", state: "Choose your state." };
  const check = (el: HTMLInputElement | HTMLSelectElement) => {
    if (!MSG[el.name]) return;
    setErrs((e) => ({ ...e, [el.name]: el.validity.valid ? "" : MSG[el.name] }));
  };
  const progress = () => {
    const f = formRef.current; if (!f) return;
    const ok = (names: string[]) => names.every((n) => (f.elements.namedItem(n) as HTMLInputElement | null)?.validity.valid);
    setDone({ details: ok(["name", "email", "phone"]), delivery: ok(["line1", "pin", "city", "state"]) });
  };
  const fieldProps = (name: string) => ({
    "aria-invalid": errs[name] ? true : undefined, "aria-describedby": errs[name] ? `${name}-err` : undefined,
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => check(e.currentTarget),
    onInput: (e: React.FormEvent<HTMLInputElement | HTMLSelectElement>) => { if (errs[name]) check(e.currentTarget); },
  });
  const Err = ({ name }: { name: string }) => errs[name] ? <p id={`${name}-err`} className="mt-1 text-xs text-accent-dark">{errs[name]}</p> : null;
  const base = useRef(typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()));
  const idemKey = useMemo(() => `${base.current}:${JSON.stringify([items, applied, method, delivery])}`.slice(0, 80), [items, applied, method, delivery]);

  if (ready && !items.length && !pending) {
    return <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-4xl">Your bag is empty</h1><Link href="/collections" className="btn btn-dark mt-6">Shop now</Link></div>;
  }

  async function checkPin(v: string) {
    setPin(v);
    if (v.length === 6) { const r = await (await fetch(`/api/pin?pin=${v}`)).json(); setPinNote({ text: r.message, cod: r.codAvailable, ok: r.serviceable }); if (!r.codAvailable && method === "cod") setMethod("online"); }
    else setPinNote(null);
  }

  async function finish(number: string, token: string) { clear(); router.push(`/order-success?o=${encodeURIComponent(number)}&t=${encodeURIComponent(token)}`); }

  async function verify(p: Pending, paymentId: string, signature: string) {
    const r = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gatewayOrderId: p.gatewayOrderId, paymentId, signature }) });
    const j = await r.json();
    if (!r.ok) { setError(j.error || "Payment could not be verified."); setBusy(false); return; }
    await finish(j.number, j.token);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const body = {
      items, method, coupon: applied, idemKey,
      name: f.get("name"), email: f.get("email"), phone: f.get("phone"),
      address: { line1: f.get("line1"), line2: f.get("line2") || "", city: f.get("city"), state: f.get("state"), pin: f.get("pin") },
      delivery,
      billing: sameBilling ? null : { name: f.get("b_name"), line1: f.get("b_line1"), line2: f.get("b_line2") || "", city: f.get("b_city"), state: f.get("b_state"), pin: f.get("b_pin") },
    };
    const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) { setError(j.error || "Could not place the order."); setBusy(false); return; }
    if (j.method === "cod") return finish(j.number, j.token);
    const p: Pending = { number: j.number, token: j.token, gatewayOrderId: j.gateway.orderId, total: j.total, mock: j.gateway.mock };
    if (j.gateway.mock) { setPending(p); setBusy(false); return; }
    await new Promise<void>((res, rej) => { if (window.Razorpay) return res(); const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => res(); s.onerror = () => rej(); document.body.appendChild(s); }).catch(() => setError("Could not load the payment window."));
    if (!window.Razorpay) { setBusy(false); return; }
    new window.Razorpay({
      key: j.gateway.keyId, amount: j.gateway.amountPaise, currency: "INR", order_id: j.gateway.orderId, name: "Checkout",
      prefill: { name: body.name, email: body.email, contact: body.phone },
      handler: (res: { razorpay_payment_id: string; razorpay_signature: string }) => verify(p, res.razorpay_payment_id, res.razorpay_signature),
      modal: { ondismiss: () => { setBusy(false); setError("Payment was not completed. Your items are held for 15 minutes."); setPending(p); } },
    }).open();
  }

  async function simulate(outcome: "success" | "failure") {
    if (!pending) return;
    setBusy(true); setError("");
    const r = await fetch("/api/payments/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gatewayOrderId: pending.gatewayOrderId, outcome }) });
    const j = await r.json();
    if (outcome === "failure") { setBusy(false); setError("The payment failed. You can try again. Your items are held for 15 minutes."); return; }
    if (!r.ok) { setBusy(false); setError(j.error || "Payment failed."); return; }
    await finish(j.number, j.token);
  }

  const step = !done.details ? 0 : !done.delivery ? 1 : 2;
  const STEPS = ["Details", "Delivery", "Payment"];
  const summary = quote && (
    <>
      <button type="button" onClick={() => setShowLines((v) => !v)} aria-expanded={showLines} className="flex w-full items-center justify-between lg:hidden">
        <span className="font-display text-2xl">Order summary</span>
        <span className="flex items-center gap-2 text-sm font-medium">{inr(quote.total)} <ChevronDown size={16} className={`transition-transform ${showLines ? "rotate-180" : ""}`} /></span>
      </button>
      <h2 className="mb-4 hidden text-2xl lg:block">Order summary</h2>
      <div className={`${showLines ? "mt-4 block" : "hidden"} lg:block`}><OrderSummary quote={quote} method={method} /></div>
    </>
  );
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="t-section">Checkout</h1>
      <ol className="mt-6 flex max-w-xl items-center gap-2 text-xs uppercase tracking-[0.14em]" aria-label="Checkout progress">
        {STEPS.map((t, i) => (
          <li key={t} className="flex flex-1 items-center gap-2" aria-current={i === step ? "step" : undefined}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] transition-colors ${i < step ? "border-teal-dark bg-teal-dark text-white" : i === step ? "border-ink bg-ink text-paper" : "border-line text-muted"}`}>{i < step ? <Check size={14} aria-label="done" /> : i + 1}</span>
            <span className={i <= step ? "text-ink" : "text-muted"}>{t}</span>
            {i < 2 && <span aria-hidden="true" className={`h-px flex-1 ${i < step ? "bg-teal-dark" : "bg-line"}`} />}
          </li>
        ))}
      </ol>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
        <aside className="h-fit rounded-md bg-paper p-5 shadow-float ring-1 ring-line/70 sm:p-6 lg:sticky lg:top-24 lg:order-last">
          {summary}
          <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(code); }}>
            <label htmlFor="promo" className="sr-only">Coupon code</label>
            <input id="promo" className="field" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn btn-line">Apply</button>
          </form>
          {quote?.couponError && <p role="alert" className="mt-2 text-sm text-accent-dark">{quote.couponError}</p>}
          {quote?.coupon && <p role="status" className="mt-2 text-sm text-teal-dark">Coupon {quote.coupon.code} applied.</p>}
          {quote?.issues.map((i) => <p key={i.message} role="alert" className="mt-2 text-sm text-accent-dark">{i.message}</p>)}
          <ul className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-[10px] uppercase tracking-wider text-muted">
            <li className="flex flex-col items-center gap-1"><ShieldCheck size={16} className="text-ink" />Verified payments</li>
            <li className="flex flex-col items-center gap-1"><Truck size={16} className="text-ink" />Tracked delivery</li>
            <li className="flex flex-col items-center gap-1"><RotateCcw size={16} className="text-ink" />7-day returns</li>
          </ul>
        </aside>

        <form ref={formRef} onSubmit={submit} onInput={progress} onChange={progress} className="space-y-6" noValidate={false}>
          <fieldset className="space-y-4 rounded-md bg-paper p-5 shadow-card ring-1 ring-line/60 sm:p-6"><legend className="sr-only">Contact</legend>
            <p className="flex items-center gap-2 font-display text-2xl"><span className="eyebrow font-sans text-muted">01</span> Contact</p>
            <div><label className="label" htmlFor="name">Full name</label><input id="name" name="name" required minLength={2} autoComplete="name" className="field" {...fieldProps("name")} /><Err name="name" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" className="field" {...fieldProps("email")} /><Err name="email" /></div>
              <div><label className="label" htmlFor="phone">Mobile number</label><input id="phone" name="phone" inputMode="numeric" pattern="[6-9][0-9]{9}" title="10-digit Indian mobile number" required autoComplete="tel-national" className="field" {...fieldProps("phone")} /><Err name="phone" /></div>
            </div>
          </fieldset>
          <fieldset className="space-y-4 rounded-md bg-paper p-5 shadow-card ring-1 ring-line/60 sm:p-6"><legend className="sr-only">Shipping address</legend>
            <p className="flex items-center gap-2 font-display text-2xl"><span className="eyebrow font-sans text-muted">02</span> Delivery</p>
            <div><label className="label" htmlFor="line1">Address</label><input id="line1" name="line1" required autoComplete="address-line1" className="field" {...fieldProps("line1")} /><Err name="line1" /></div>
            <div><label className="label" htmlFor="line2">Apartment, landmark (optional)</label><input id="line2" name="line2" autoComplete="address-line2" className="field" /></div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><label className="label" htmlFor="pin">PIN code</label><input id="pin" name="pin" required inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" value={pin} onChange={(e) => checkPin(e.target.value.replace(/\D/g, ""))} autoComplete="postal-code" className="field" {...fieldProps("pin")} /><Err name="pin" /></div>
              <div><label className="label" htmlFor="city">City</label><input id="city" name="city" required autoComplete="address-level2" className="field" {...fieldProps("city")} /><Err name="city" /></div>
              <div><label className="label" htmlFor="state">State</label><select id="state" name="state" required className="field" defaultValue="" {...fieldProps("state")}><option value="" disabled>Select</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select><Err name="state" /></div>
            </div>
            {pinNote && <p role="status" className={`flex items-center gap-2 text-sm ${pinNote.ok ? "text-teal-dark" : "text-accent-dark"}`}>{pinNote.ok && <Truck size={15} />}{pinNote.text}</p>}
          </fieldset>
          <fieldset className="space-y-3 rounded-md bg-paper p-5 shadow-card ring-1 ring-line/60 sm:p-6"><legend className="sr-only">Delivery method</legend>
            <p className="flex items-center gap-2 font-display text-2xl"><span className="eyebrow font-sans text-muted">03</span> Delivery method</p>
            {([["standard", "Standard delivery", `${deliveryInfo.standard} · ${quote && quote.subtotal - quote.discount >= quote.freeShippingAbove ? "Free" : "Free above ₹" + (quote?.freeShippingAbove ?? 0).toLocaleString("en-IN")}`], ["express", "Express delivery", `${deliveryInfo.express} · +₹${deliveryInfo.expressFee}`]] as const).map(([v, t, d]) => (
              <label key={v} className={`flex cursor-pointer items-start gap-3 rounded-sm border p-4 transition ${delivery === v ? "border-ink bg-linen/50" : "border-line hover:border-ink/50"}`}>
                <input type="radio" name="delivery" checked={delivery === v} onChange={() => setDelivery(v)} className="mt-1 accent-[#302721]" />
                <span><span className="block font-medium">{t}</span><span className="text-sm text-muted">{d}</span></span>
              </label>
            ))}
          </fieldset>
          <fieldset className="space-y-4 rounded-md bg-paper p-5 shadow-card ring-1 ring-line/60 sm:p-6"><legend className="sr-only">Billing address</legend>
            <p className="font-display text-2xl">Billing address</p>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={sameBilling} onChange={(e) => setSameBilling(e.target.checked)} className="h-4 w-4 accent-[#302721]" /> Same as shipping address</label>
            {!sameBilling && (
              <div className="space-y-4">
                <div><label className="label" htmlFor="b_name">Billing name</label><input id="b_name" name="b_name" required minLength={2} autoComplete="billing name" className="field" /></div>
                <div><label className="label" htmlFor="b_line1">Billing address</label><input id="b_line1" name="b_line1" required autoComplete="billing address-line1" className="field" /></div>
                <div><label className="label" htmlFor="b_line2">Apartment, landmark (optional)</label><input id="b_line2" name="b_line2" autoComplete="billing address-line2" className="field" /></div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div><label className="label" htmlFor="b_pin">Billing PIN code</label><input id="b_pin" name="b_pin" required inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" autoComplete="billing postal-code" className="field" /></div>
                  <div><label className="label" htmlFor="b_city">Billing city</label><input id="b_city" name="b_city" required autoComplete="billing address-level2" className="field" /></div>
                  <div><label className="label" htmlFor="b_state">Billing state</label><select id="b_state" name="b_state" required className="field" defaultValue=""><option value="" disabled>Select</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
                </div>
              </div>
            )}
          </fieldset>
          <fieldset className="space-y-3 rounded-md bg-paper p-5 shadow-card ring-1 ring-line/60 sm:p-6"><legend className="sr-only">Payment</legend>
            <p className="flex items-center gap-2 font-display text-2xl"><span className="eyebrow font-sans text-muted">04</span> Payment</p>
            <p className="flex items-center gap-2 text-sm text-muted"><Lock size={14} /> Payments are confirmed by our server before your order is accepted. We never see your card details.</p>
            {onlineEnabled && <label className={`flex cursor-pointer items-start gap-3 rounded-sm border p-4 transition ${method === "online" ? "border-ink bg-linen/50" : "border-line hover:border-ink/50"}`}><input type="radio" name="method" checked={method === "online"} onChange={() => setMethod("online")} className="mt-1 accent-[#26231f]" /><span><span className="block font-medium">UPI, cards and netbanking</span><span className="text-sm text-muted">{live ? "Secure payment by Razorpay." : "Demo gateway: no real money moves. Connect Razorpay keys to go live."}</span></span></label>}
            {codEnabled && <label className={`flex items-start gap-3 rounded-sm border p-4 transition ${method === "cod" ? "border-ink bg-linen/50" : "border-line hover:border-ink/50"} ${pinNote && !pinNote.cod ? "opacity-50" : "cursor-pointer"}`}><input type="radio" name="method" disabled={!!pinNote && !pinNote.cod} checked={method === "cod"} onChange={() => setMethod("cod")} className="mt-1 accent-[#26231f]" /><span><span className="block font-medium">Cash on delivery</span><span className="text-sm text-muted">Extra fee applies. Available for orders up to ₹{codMax.toLocaleString("en-IN")}.</span></span></label>}
          </fieldset>
          {error && <p role="alert" className="rounded-sm border border-accent bg-accent/10 p-3 text-sm text-accent-dark">{error}</p>}
          <button disabled={busy || !quote || (quote?.issues.length ?? 0) > 0} className="btn btn-dark w-full sm:w-auto sm:min-w-64">{busy ? "Please wait…" : method === "cod" ? "Place order" : "Continue to payment"}{quote && !busy ? ` · ${inr(quote.total)}` : ""}</button>
        </form>
      </div>

      {pending && pending.mock && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-night/60 p-4" role="dialog" aria-modal="true" aria-label="Simulated payment">
          <div className="fade-up w-full max-w-sm rounded-md bg-paper p-6 shadow-lift">
            <p className="eyebrow text-accent-dark">Demo gateway · no real payment</p>
            <h2 className="mt-2 text-3xl">Pay ₹{pending.total.toLocaleString("en-IN")}</h2>
            <p className="mt-2 text-sm text-muted">Order {pending.number}. This simulates Razorpay test mode. The payment is still verified on the server with a signature.</p>
            {error && <p role="alert" className="mt-3 text-sm text-accent-dark">{error}</p>}
            <div className="mt-5 grid gap-2"><button disabled={busy} onClick={() => simulate("success")} className="btn btn-dark">Simulate successful payment</button><button disabled={busy} onClick={() => simulate("failure")} className="btn btn-line">Simulate failed payment</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
