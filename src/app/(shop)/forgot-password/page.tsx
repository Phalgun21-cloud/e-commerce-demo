import type { Metadata } from "next";
import Link from "next/link";
import { forgotAction } from "@/app/actions/account";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default async function Forgot({ searchParams }: { searchParams: Promise<{ sent?: string; err?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="t-section">Forgot password</h1>
      {sp.sent ? (
        <div role="status" className="mt-6 border border-line bg-white p-5 text-sm">
          <p>If an account exists for that email, a reset link has been sent. It is valid for one hour.</p>
          <p className="mt-3 text-xs text-muted">Demo note: email delivery is not configured yet, so the link is written to the server log. Connect an email provider before launch (see README).</p>
        </div>
      ) : (
        <form action={forgotAction} className="mt-6 space-y-4">
          <p className="text-sm text-muted">Enter the email you used to create your account and we will send you a link to reset your password.</p>
          <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" className="field" /></div>
          {sp.err && <p role="alert" className="text-sm text-accent-dark">{sp.err}</p>}
          <button className="btn btn-dark w-full">Send reset link</button>
        </form>
      )}
      <p className="mt-6 text-sm"><Link href="/account" className="underline">Back to sign in</Link></p>
    </div>
  );
}
