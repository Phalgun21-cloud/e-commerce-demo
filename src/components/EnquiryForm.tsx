"use client";
import { useState } from "react";

export function EnquiryForm({ kind, placeholder }: { kind: "custom" | "contact"; placeholder: string }) {
  const [state, setState] = useState<{ ok: boolean; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setState(null);
      const f = new FormData(e.currentTarget);
      const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, name: f.get("name"), phone: f.get("phone"), email: f.get("email"), message: f.get("message") }) });
      const j = await r.json(); setBusy(false);
      if (r.ok) { setState({ ok: true, msg: "Thank you. We have your message and will reply soon." }); (e.target as HTMLFormElement).reset(); } else setState({ ok: false, msg: j.error || "Could not send." });
    }}>
      <div><label className="label" htmlFor="e-name">Name</label><input id="e-name" name="name" required className="field" autoComplete="name" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="e-phone">Mobile</label><input id="e-phone" name="phone" inputMode="numeric" className="field" autoComplete="tel-national" /></div>
        <div><label className="label" htmlFor="e-email">Email</label><input id="e-email" name="email" type="email" className="field" autoComplete="email" /></div>
      </div>
      <div><label className="label" htmlFor="e-msg">Message</label><textarea id="e-msg" name="message" required minLength={10} rows={5} className="field" placeholder={placeholder} /></div>
      {state && <p role="status" className={`text-sm ${state.ok ? "" : "text-accent-dark"}`}>{state.msg}</p>}
      <button disabled={busy} className="btn btn-dark">{busy ? "Sending…" : "Send"}</button>
    </form>
  );
}
