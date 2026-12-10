"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";

import { waLink } from "@/lib/wa";
export { waLink };

/** WhatsApp button with a one-time "Questions?" bubble after a few seconds (dismissal remembered on this device). */
export function WhatsAppFab({ number, store }: { number: string; store: string }) {
  const [tip, setTip] = useState(false);
  const path = usePathname();
  const onProduct = path.startsWith("/products/");
  useEffect(() => {
    if (!onProduct) { setTip(false); return; }
    let seen = false;
    try { seen = localStorage.getItem("ak_wa_tip") === "1"; } catch { /* storage blocked */ }
    if (seen) return;
    const t = setTimeout(() => setTip(true), 12000);
    return () => clearTimeout(t);
  }, [onProduct]);
  const dismiss = () => { setTip(false); try { localStorage.setItem("ak_wa_tip", "1"); } catch { /* ignore */ } };
  return (
    <div className="fixed bottom-5 right-5 z-30 flex items-end gap-3 max-md:bottom-[calc(5rem+var(--buybar,0px))]">
      {tip && (
        <div role="status" className="fade-up relative mb-2 flex items-center gap-1 rounded-md bg-paper py-2 pl-4 pr-1 text-sm shadow-float ring-1 ring-line">
          <span>Need help with sizing?</span>
          <button onClick={dismiss} aria-label="Dismiss chat tip" className="flex h-9 w-9 items-center justify-center text-muted hover:text-ink"><X size={14} /></button>
          <span aria-hidden="true" className="absolute -right-1.5 bottom-3 h-3 w-3 rotate-45 bg-paper ring-1 ring-line [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
        </div>
      )}
      <a href={waLink(number, `Hi ${store}, I have a question.`)} target="_blank" rel="noopener noreferrer" onClick={dismiss}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1f7a4d] text-white shadow-float transition duration-300 hover:-translate-y-0.5 hover:shadow-lift" aria-label="Chat with us on WhatsApp">
        <MessageCircle size={22} />
      </a>
    </div>
  );
}
