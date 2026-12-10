import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/server/auth";
import { all } from "@/server/db";
import { listAddresses } from "@/server/account";
import { AuthTabs } from "@/components/AuthForms";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { logoutAction } from "@/app/actions/auth";
import { addAddressAction, defaultAddressAction, deleteAddressAction, passwordAction, profileAction } from "@/app/actions/account";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Other"];
const TABS = [["orders", "Orders"], ["profile", "Profile"], ["addresses", "Addresses"]] as const;

export default async function Account({ searchParams }: { searchParams: Promise<{ tab?: string; ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const u = await currentUser();
  if (!u) return <div className="px-4 py-14"><h1 className="mb-8 text-center text-4xl">Your account</h1>{sp.ok && <p role="status" className="mx-auto mb-6 max-w-md text-center text-sm">{sp.ok}</p>}<AuthTabs /></div>;
  const tab = TABS.some(([t]) => t === sp.tab) ? sp.tab : "orders";
  // Ownership is enforced in the query itself: only this user's orders are ever selected.
  const orders = await all<{ number: string; access_token: string; total: number; status: string; payment_status: string; created_at: string; tracking_courier: string | null; tracking_awb: string | null; items: number }>(
    "SELECT number, access_token, total, status, payment_status, created_at, tracking_courier, tracking_awb, (SELECT SUM(qty) FROM order_items WHERE order_id=orders.id) AS items FROM orders WHERE user_id=? ORDER BY id DESC", u.id);
  const addresses = u.role === "customer" ? await listAddresses(u.id) : [];
  const full = await (await import("@/server/db")).one<{ phone: string | null }>("SELECT phone FROM users WHERE id=?", u.id);
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="eyebrow text-muted">My account</p><h1 className="t-section mt-1">Hello, {u.name.split(" ")[0]}</h1><p className="text-sm text-muted">{u.email}</p></div>
        <form action={logoutAction}><button className="btn btn-line">Sign out</button></form>
      </div>
      {(u.role === "admin" || u.role === "staff") && <p className="mt-4 text-sm"><Link href="/admin" className="underline">Go to the dashboard</Link></p>}
      <nav aria-label="Account sections" className="mt-8 flex gap-1 border-b border-line">
        {TABS.map(([t, l]) => <Link key={t} href={`/account?tab=${t}`} aria-current={tab === t ? "page" : undefined} className="-mb-px border-b-2 border-transparent px-4 py-3 text-xs uppercase tracking-[0.18em] aria-[current=page]:border-ink">{l}</Link>)}
        <Link href="/wishlist" className="px-4 py-3 text-xs uppercase tracking-[0.18em] text-muted hover:text-ink">Wishlist</Link>
      </nav>
      {sp.ok && <p role="status" className="mt-6 border border-line bg-white p-3 text-sm">{sp.ok}</p>}
      {sp.err && <p role="alert" className="mt-6 border border-accent bg-accent/10 p-3 text-sm text-accent-dark">{sp.err}</p>}

      {tab === "orders" && (
        <section className="mt-8">
          {!orders.length ? <p className="text-muted">No orders yet. <Link href="/collections/new-arrivals" className="underline">Explore new arrivals</Link>.</p> : (
            <ul className="divide-y divide-line border-y border-line">
              {orders.map((o) => (
                <li key={o.number} className="flex flex-wrap items-center justify-between gap-3 py-5">
                  <div><p className="font-medium">{o.number}</p><p className="text-xs text-muted">{new Date(o.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })} · {o.items} item{o.items === 1 ? "" : "s"} · {inr(o.total)}</p>
                    {o.tracking_awb && <p className="mt-1 text-xs">Tracking: {o.tracking_courier} {o.tracking_awb}</p>}</div>
                  <div className="flex items-center gap-3"><span className="rounded-full bg-linen px-3 py-1 text-xs capitalize">{o.status}</span>
                    <Link href={`/order-success?o=${o.number}&t=${o.access_token}`} className="btn btn-line !py-2">Details &amp; tracking</Link></div>
                </li>
              ))}
            </ul>
          )}
          <RecentlyViewed exclude={0} />
        </section>
      )}

      {tab === "profile" && u.role === "customer" && (
        <section className="mt-8 grid gap-10 md:grid-cols-2">
          <form action={profileAction} className="space-y-4">
            <h2 className="font-display text-2xl">Profile</h2>
            <div><label className="label" htmlFor="name">Full name</label><input id="name" name="name" defaultValue={u.name} required className="field" /></div>
            <div><label className="label" htmlFor="phone">Mobile number</label><input id="phone" name="phone" inputMode="numeric" defaultValue={full?.phone ?? ""} className="field" /></div>
            <div><p className="label">Email</p><p className="text-sm">{u.email}</p></div>
            <button className="btn btn-dark">Save profile</button>
          </form>
          <form action={passwordAction} className="space-y-4">
            <h2 className="font-display text-2xl">Change password</h2>
            <div><label className="label" htmlFor="current">Current password</label><input id="current" name="current" type="password" required autoComplete="current-password" className="field" /></div>
            <div><label className="label" htmlFor="next">New password (8+ characters)</label><input id="next" name="next" type="password" minLength={8} required autoComplete="new-password" className="field" /></div>
            <button className="btn btn-line">Update password</button>
          </form>
        </section>
      )}

      {tab === "addresses" && u.role === "customer" && (
        <section className="mt-8 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl">Saved addresses</h2>
            {!addresses.length && <p className="mt-3 text-sm text-muted">No saved addresses yet.</p>}
            <ul className="mt-4 space-y-3">
              {addresses.map((a) => (
                <li key={a.id} className="border border-line bg-white p-4 text-sm">
                  <p className="font-medium">{a.label}{a.is_default ? <span className="ml-2 rounded-full bg-linen px-2 py-0.5 text-[10px] uppercase tracking-wider">Default</span> : null}</p>
                  <p className="mt-1">{a.name}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.state} {a.pin}<br />{a.phone}</p>
                  <div className="mt-3 flex gap-3">
                    {!a.is_default && <form action={defaultAddressAction}><input type="hidden" name="id" value={a.id} /><button className="text-xs underline">Make default</button></form>}
                    <form action={deleteAddressAction}><input type="hidden" name="id" value={a.id} /><button className="text-xs text-accent-dark underline">Remove</button></form>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <form action={addAddressAction} className="space-y-3">
            <h2 className="font-display text-2xl">Add an address</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label" htmlFor="a-label">Label</label><input id="a-label" name="label" placeholder="Home, Office…" className="field" /></div>
              <div><label className="label" htmlFor="a-name">Recipient name</label><input id="a-name" name="name" required defaultValue={u.name} className="field" /></div>
            </div>
            <div><label className="label" htmlFor="a-phone">Mobile number</label><input id="a-phone" name="phone" required inputMode="numeric" pattern="[6-9][0-9]{9}" className="field" /></div>
            <div><label className="label" htmlFor="a-line1">Address</label><input id="a-line1" name="line1" required className="field" /></div>
            <div><label className="label" htmlFor="a-line2">Apartment, landmark (optional)</label><input id="a-line2" name="line2" className="field" /></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label" htmlFor="a-pin">PIN code</label><input id="a-pin" name="pin" required inputMode="numeric" maxLength={6} className="field" /></div>
              <div><label className="label" htmlFor="a-city">City</label><input id="a-city" name="city" required className="field" /></div>
              <div><label className="label" htmlFor="a-state">State</label><select id="a-state" name="state" required defaultValue="" className="field"><option value="" disabled>Select</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="is_default" className="h-4 w-4 accent-[#302721]" /> Make this my default address</label>
            <button className="btn btn-dark">Save address</button>
          </form>
        </section>
      )}
    </div>
  );
}
