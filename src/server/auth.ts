import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { one, run } from "./db.ts";
import { hashPassword, nowIso, rateLimit, randomToken, sha256, verifyPassword } from "./util.ts";

export const SESSION_COOKIE = "ak_session";
export type Role = "customer" | "admin" | "staff";
export interface SessionUser { id: number; email: string; name: string; phone: string | null; role: Role }

export async function createSession(userId: number, role: Role) {
  const staff = role !== "customer";
  const ttl = staff ? 8 * 3600 : 14 * 86400; // staff sessions are short
  const token = randomToken(32);
  await run("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)", sha256(token), userId, new Date(Date.now() + ttl * 1000).toISOString());
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: ttl });
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const t = jar.get(SESSION_COOKIE)?.value;
  if (!t) return null;
  const u = await one<SessionUser & { expires_at: string }>(
    `SELECT u.id, u.email, u.name, u.phone, u.role, s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?`, sha256(t));
  if (!u) return null;
  if (u.expires_at < nowIso()) { await run("DELETE FROM sessions WHERE token_hash=?", sha256(t)); return null; }
  return { id: u.id, email: u.email, name: u.name, phone: u.phone, role: u.role };
}

export async function destroySession() {
  const jar = await cookies();
  const t = jar.get(SESSION_COOKIE)?.value;
  if (t) await run("DELETE FROM sessions WHERE token_hash=?", sha256(t));
  jar.delete(SESSION_COOKIE);
}

/** Server-side role gate. Call at the top of every admin page and admin action. */
export async function requireStaff(roles: Role[] = ["admin", "staff"]): Promise<SessionUser> {
  const u = await currentUser();
  if (!u || !roles.includes(u.role)) redirect("/admin/login");
  return u;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") || "local").split(",")[0].trim();
}

export async function loginUser(email: string, password: string, adminOnly: boolean): Promise<{ ok: true; role: Role } | { ok: false; error: string }> {
  const ip = await clientIp();
  const e = email.trim().toLowerCase();
  if (!rateLimit(`login:${ip}:${e}`, 8, 10 * 60_000)) return { ok: false, error: "Too many attempts. Please wait a few minutes." };
  const u = await one<{ id: number; password_hash: string; role: Role }>("SELECT id, password_hash, role FROM users WHERE email=?", e);
  // Always run a hash comparison so timing does not reveal whether the email exists.
  const valid = u ? verifyPassword(password, u.password_hash) : verifyPassword(password, "scrypt$00$00");
  if (!u || !valid || (adminOnly && u.role === "customer")) return { ok: false, error: "Incorrect email or password." };
  await createSession(u.id, u.role);
  return { ok: true, role: u.role };
}

export async function registerCustomer(name: string, email: string, phone: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const ip = await clientIp();
  if (!rateLimit(`register:${ip}`, 5, 60 * 60_000)) return { ok: false, error: "Too many sign-ups. Try again later." };
  const e = email.trim().toLowerCase();
  if (name.trim().length < 2) return { ok: false, error: "Please enter your name." };
  if (!/^\S+@\S+\.\S+$/.test(e)) return { ok: false, error: "Please enter a valid email." };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (await one("SELECT 1 FROM users WHERE email=?", e)) return { ok: false, error: "An account with this email already exists." };
  const r = await run("INSERT INTO users(email,name,phone,password_hash,role,created_at) VALUES(?,?,?,?,?,?)", e, name.trim(), phone.trim() || null, hashPassword(password), "customer", nowIso());
  await createSession(r.id, "customer");
  return { ok: true };
}
