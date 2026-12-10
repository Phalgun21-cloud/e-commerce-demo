import { z } from "zod";
import { all, one, run, tx } from "./db.ts";
import { hashPassword, nowIso, randomToken, sha256, verifyPassword } from "./util.ts";

export interface Address { id: number; label: string; name: string; phone: string; line1: string; line2: string; city: string; state: string; pin: string; is_default: number }

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(80),
  phone: z.string().trim().regex(/^([6-9][0-9]{9})?$/, "Enter a valid 10-digit mobile number or leave it blank."),
});
export const addressSchema = z.object({
  label: z.string().trim().max(30).default("Home"),
  name: z.string().trim().min(2, "Enter the recipient's name.").max(80),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number."),
  line1: z.string().trim().min(3, "Enter the address.").max(150),
  line2: z.string().trim().max(150).default(""),
  city: z.string().trim().min(2, "Enter the city.").max(60),
  state: z.string().trim().min(2, "Choose the state.").max(60),
  pin: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code."),
});

export async function updateProfile(userId: number, input: unknown) {
  const d = profileSchema.parse(input);
  await run("UPDATE users SET name=?, phone=? WHERE id=?", d.name, d.phone || null, userId);
}

export async function changePassword(userId: number, current: string, next: string) {
  const u = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id=?", userId);
  if (!u || !verifyPassword(current, u.password_hash)) return { ok: false as const, error: "Your current password is incorrect." };
  if (next.length < 8) return { ok: false as const, error: "New password must be at least 8 characters." };
  await run("UPDATE users SET password_hash=? WHERE id=?", hashPassword(next), userId);
  return { ok: true as const };
}

export const listAddresses = async (userId: number) => await all<Address>("SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC, id DESC", userId);
export async function addAddress(userId: number, input: unknown, makeDefault: boolean) {
  const d = addressSchema.parse(input);
  return await tx(async () => {
    const first = !await one("SELECT 1 FROM addresses WHERE user_id=?", userId);
    if (makeDefault || first) await run("UPDATE addresses SET is_default=0 WHERE user_id=?", userId);
    await run("INSERT INTO addresses(user_id,label,name,phone,line1,line2,city,state,pin,is_default,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
      userId, d.label || "Home", d.name, d.phone, d.line1, d.line2, d.city, d.state, d.pin, makeDefault || first ? 1 : 0, nowIso());
  });
}
// Ownership enforced in every query: a user can only touch their own addresses.
export const deleteAddress = async (userId: number, id: number) => await run("DELETE FROM addresses WHERE id=? AND user_id=?", id, userId);
export async function setDefaultAddress(userId: number, id: number) {
  await tx(async () => {
    if (!await one("SELECT 1 FROM addresses WHERE id=? AND user_id=?", id, userId)) return;
    await run("UPDATE addresses SET is_default=0 WHERE user_id=?", userId);
    await run("UPDATE addresses SET is_default=1 WHERE id=? AND user_id=?", id, userId);
  });
}

/** Creates a one-hour reset token for a customer account. Returns the raw token (to be emailed) or null if no such customer. */
export async function createPasswordReset(email: string): Promise<string | null> {
  const u = await one<{ id: number }>("SELECT id FROM users WHERE email=? AND role='customer'", email.trim().toLowerCase());
  if (!u) return null;
  const token = randomToken(32);
  await run("INSERT INTO password_resets(token_hash,user_id,expires_at) VALUES(?,?,?)", sha256(token), u.id, new Date(Date.now() + 3600_000).toISOString());
  return token;
}

export async function resetPassword(token: string, password: string) {
  if (password.length < 8) return { ok: false as const, error: "Password must be at least 8 characters." };
  return await tx(async () => {
    const r = await one<{ user_id: number; expires_at: string; used: number }>("SELECT user_id, expires_at, used FROM password_resets WHERE token_hash=?", sha256(token));
    if (!r || r.used || r.expires_at < nowIso()) return { ok: false as const, error: "This reset link is invalid or has expired. Please request a new one." };
    await run("UPDATE password_resets SET used=1 WHERE token_hash=?", sha256(token));
    await run("UPDATE users SET password_hash=? WHERE id=?", hashPassword(password), r.user_id);
    await run("DELETE FROM sessions WHERE user_id=?", r.user_id); // sign out everywhere after a reset
    return { ok: true as const };
  });
}
