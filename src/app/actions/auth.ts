"use server";
import { redirect } from "next/navigation";
import { destroySession, loginUser, registerCustomer } from "@/server/auth";

export type FormState = { error?: string; values?: Record<string, string> } | undefined;
const str = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function loginAction(_: FormState, f: FormData): Promise<FormState> {
  const r = await loginUser(str(f, "email"), str(f, "password"), false);
  if (!r.ok) return { error: r.error, values: { email: str(f, "email") } };
  redirect(r.role === "customer" ? "/account" : "/admin");
}
export async function adminLoginAction(_: FormState, f: FormData): Promise<FormState> {
  const r = await loginUser(str(f, "email"), str(f, "password"), true);
  if (!r.ok) return { error: r.error, values: { email: str(f, "email") } };
  redirect("/admin");
}
export async function registerAction(_: FormState, f: FormData): Promise<FormState> {
  const r = await registerCustomer(str(f, "name"), str(f, "email"), str(f, "phone"), str(f, "password"));
  if (!r.ok) return { error: r.error, values: { name: str(f, "name"), email: str(f, "email"), phone: str(f, "phone") } };
  redirect("/account");
}
export async function logoutAction() {
  await destroySession();
  redirect("/");
}
export async function adminLogoutAction() {
  await destroySession();
  redirect("/admin/login");
}
