"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { ZodError } from "zod";
import { currentUser } from "@/server/auth";
import { addAddress, changePassword, createPasswordReset, deleteAddress, resetPassword, setDefaultAddress, updateProfile } from "@/server/account";
import { rateLimit } from "@/server/util";

const enc = encodeURIComponent;
const str = (f: FormData, k: string) => String(f.get(k) ?? "");
async function me() { const u = await currentUser(); if (!u || u.role !== "customer") redirect("/account"); return u; }
const msg = (e: unknown) => (e instanceof ZodError ? e.issues[0]?.message : e instanceof Error ? e.message : "Something went wrong.");

export async function profileAction(f: FormData) {
  const u = await me();
  try { await updateProfile(u.id, { name: str(f, "name"), phone: str(f, "phone") }); } catch (e) { redirect(`/account?tab=profile&err=${enc(msg(e))}`); }
  redirect(`/account?tab=profile&ok=${enc("Profile updated.")}`);
}
export async function passwordAction(f: FormData) {
  const u = await me();
  const r = await changePassword(u.id, str(f, "current"), str(f, "next"));
  redirect(`/account?tab=profile&${r.ok ? "ok=" + enc("Password changed.") : "err=" + enc(r.error)}`);
}
export async function addAddressAction(f: FormData) {
  const u = await me();
  try { await addAddress(u.id, Object.fromEntries(["label", "name", "phone", "line1", "line2", "city", "state", "pin"].map((k) => [k, str(f, k)])), !!f.get("is_default")); }
  catch (e) { redirect(`/account?tab=addresses&err=${enc(msg(e))}`); }
  redirect(`/account?tab=addresses&ok=${enc("Address saved.")}`);
}
export async function deleteAddressAction(f: FormData) { const u = await me(); await deleteAddress(u.id, Number(str(f, "id"))); redirect(`/account?tab=addresses&ok=${enc("Address removed.")}`); }
export async function defaultAddressAction(f: FormData) { const u = await me(); await setDefaultAddress(u.id, Number(str(f, "id"))); redirect(`/account?tab=addresses&ok=${enc("Default address updated.")}`); }

export async function forgotAction(f: FormData) {
  const ip = ((await headers()).get("x-forwarded-for") || "local").split(",")[0];
  if (!rateLimit(`forgot:${ip}`, 5, 15 * 60_000)) redirect(`/forgot-password?err=${enc("Too many requests. Please try again later.")}`);
  const token = await createPasswordReset(str(f, "email"));
  if (token) {
    // Email delivery is not configured in this demo. The link is written to the server log only
    // (never shown on the page, so nobody can reset someone else's account from the browser).
    const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    console.log(JSON.stringify({ level: "info", msg: "password_reset_link", url: `${site}/reset-password?token=${token}` }));
  }
  // Same response whether or not the email exists, so accounts cannot be discovered.
  redirect(`/forgot-password?sent=1`);
}
export async function resetAction(f: FormData) {
  const r = await resetPassword(str(f, "token"), str(f, "password"));
  if (!r.ok) redirect(`/reset-password?token=${enc(str(f, "token"))}&err=${enc(r.error)}`);
  redirect(`/account?ok=${enc("Password reset. Please sign in with your new password.")}`);
}
