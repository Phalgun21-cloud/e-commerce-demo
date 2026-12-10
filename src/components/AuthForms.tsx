"use client";
import { useActionState, useState } from "react";
import { adminLoginAction, loginAction, registerAction, type FormState } from "@/app/actions/auth";

function Err({ s }: { s: FormState }) { return s?.error ? <p role="alert" className="border border-accent bg-accent/10 p-3 text-sm text-accent-dark">{s.error}</p> : null; }

export function LoginForm({ admin = false }: { admin?: boolean }) {
  const [s, action, pending] = useActionState(admin ? adminLoginAction : loginAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="username" defaultValue={s?.values?.email} className="field" /></div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
      {!admin && <p className="text-right text-xs"><a href="/forgot-password" className="underline">Forgot password?</a></p>}
      <Err s={s} />
      <button disabled={pending} className="btn btn-dark w-full">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function RegisterForm() {
  const [s, action, pending] = useActionState(registerAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="rname">Name</label><input id="rname" name="name" required autoComplete="name" defaultValue={s?.values?.name} className="field" /></div>
      <div><label className="label" htmlFor="remail">Email</label><input id="remail" name="email" type="email" required autoComplete="email" defaultValue={s?.values?.email} className="field" /></div>
      <div><label className="label" htmlFor="rphone">Mobile (optional)</label><input id="rphone" name="phone" inputMode="numeric" autoComplete="tel-national" defaultValue={s?.values?.phone} className="field" /></div>
      <div><label className="label" htmlFor="rpass">Password (8+ characters)</label><input id="rpass" name="password" type="password" minLength={8} required autoComplete="new-password" className="field" /></div>
      <Err s={s} />
      <button disabled={pending} className="btn btn-dark w-full">{pending ? "Creating…" : "Create account"}</button>
    </form>
  );
}

export function AuthTabs() {
  const [tab, setTab] = useState<"in" | "up">("in");
  return (
    <div className="mx-auto max-w-md">
      <div role="tablist" className="mb-6 grid grid-cols-2 border border-line">
        {(["in", "up"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-[44px] text-xs uppercase tracking-[0.14em] ${tab === t ? "bg-ink text-paper" : ""}`}>{t === "in" ? "Sign in" : "Create account"}</button>)}
      </div>
      {tab === "in" ? <LoginForm /> : <RegisterForm />}
    </div>
  );
}
