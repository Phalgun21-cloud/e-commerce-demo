import { LineThumb } from "./CartBits";
import type { Quote } from "@/server/orders";
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export function OrderSummary({ quote, method, hideLines = false }: { quote: Quote; method: "online" | "cod"; hideLines?: boolean }) {
  const row = (l: string, v: string, strong = false) => <div className={`flex justify-between ${strong ? "border-t border-line pt-3 text-base font-medium" : "text-sm"}`}><span>{l}</span><span>{v}</span></div>;
  return (
    <div className="space-y-2">
      {!hideLines && <ul className="mb-4 divide-y divide-line">
        {quote.lines.map((l) => (
          <li key={l.variantId} className="flex gap-3 py-3">
            <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-sm bg-linen"><LineThumb l={l} sizes="56px" /><span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] text-paper" aria-hidden="true">{l.qty}</span></div>
            <div className="flex-1 text-sm"><p className="font-medium">{l.name}</p><p className="text-xs text-muted">{l.variantLabel} · Qty {l.qty}</p></div>
            <p className="text-sm">{inr(l.unitPrice * l.qty)}</p>
          </li>
        ))}
      </ul>}
      {row("Subtotal", inr(quote.subtotal))}
      {quote.discount > 0 && row(`Discount (${quote.coupon?.code})`, "−" + inr(quote.discount))}
      {row("Shipping", quote.shipping === 0 ? "Free" : inr(quote.shipping))}
      {method === "cod" && row("Cash on delivery fee", inr(quote.codFee))}
      {row("Total", inr(quote.total), true)}
      <p className="text-xs text-muted">Includes GST of {inr(quote.tax)}.</p>
    </div>
  );
}
