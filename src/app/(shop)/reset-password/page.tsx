import type { Metadata } from "next";
import { resetAction } from "@/app/actions/account";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string; err?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="t-section">Choose a new password</h1>
      <form action={resetAction} className="mt-6 space-y-4">
        <input type="hidden" name="token" value={sp.token || ""} />
        <div><label className="label" htmlFor="password">New password (at least 8 characters)</label><input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="field" /></div>
        {sp.err && <p role="alert" className="text-sm text-accent-dark">{sp.err}</p>}
        <button className="btn btn-dark w-full">Reset password</button>
      </form>
    </div>
  );
}
