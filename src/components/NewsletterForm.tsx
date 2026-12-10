"use client";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

export function NewsletterForm() {
  const [state, setState] = useState<{ msg: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={async (e) => {
      e.preventDefault(); setBusy(true);
      const f = new FormData(e.currentTarget);
      const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: f.get("email"), consent: f.get("consent") === "on" }) });
      const j = await r.json(); setBusy(false);
      setState(r.ok ? { msg: "Thank you. You are on the list.", ok: true } : { msg: j.error || "Could not subscribe.", ok: false });
      if (r.ok) (e.target as HTMLFormElement).reset();
    }}>
      <label htmlFor="nl-email" className="sr-only">Email address</label>
      <div className="flex bg-paper p-1">
        <input id="nl-email" name="email" type="email" required autoComplete="email" placeholder="Your email address" className="min-h-[48px] w-full bg-transparent px-3 text-[15px] text-ink placeholder:text-muted focus:outline-none" />
        <button disabled={busy} className="flex min-h-[48px] shrink-0 items-center gap-2 bg-accent-dark px-5 text-xs font-medium uppercase tracking-wider text-paper transition hover:bg-studio disabled:opacity-60">Join <ArrowRight size={14} /></button>
      </div>
      <label className="mt-4 flex items-start gap-2.5 text-sm text-paper/85"><input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-[#faf8f4]" /> I agree to receive marketing emails and can unsubscribe at any time.</label>
      {state && <p role="status" className={`mt-3 text-sm ${state.ok ? "text-paper" : "font-medium text-[#ffe1d4]"}`}>{state.msg}</p>}
    </form>
  );
}
