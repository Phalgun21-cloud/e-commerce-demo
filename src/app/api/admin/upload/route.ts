import { currentUser } from "@/server/auth";
import { bad, reqIp, sameOrigin } from "@/server/http";
import { checkUpload, MAX_UPLOAD_BYTES, reencode, storage } from "@/server/storage";
import { rateLimit } from "@/server/util";
import { run } from "@/server/db";

// Admin-only product image upload. Multipart field "file". Returns { src, w, h }.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad("Blocked.", 403);
  const u = await currentUser();
  if (!u) return bad("Sign in as an admin to upload images.", 401);
  if (u.role !== "admin") return bad("Only admins can upload product images.", 403);
  if (!rateLimit(`upload:${u.id}:${reqIp(req)}`, 60, 10 * 60_000)) return bad("Too many uploads. Please wait a few minutes.", 429);
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_UPLOAD_BYTES + 64 * 1024) return bad("Images must be 5 MB or smaller.", 413);

  let file: File | null = null;
  try {
    const f = (await req.formData()).get("file");
    file = f instanceof File ? f : null;
  } catch { return bad("Send the image as multipart form data in a field named \"file\"."); }
  if (!file) return bad("No file received.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = checkUpload(bytes, file.type);
  if (!check.ok) return bad(check.error, check.status);
  try {
    const { webp, w, h } = await reencode(bytes);
    const stored = await storage().put(webp, { w, h });
    await run("INSERT INTO audit_logs(actor,action,detail,at) VALUES(?,?,?,?)", u.email, "image.upload", stored.src, new Date().toISOString());
    return Response.json(stored);
  } catch {
    return bad("The image could not be processed. Try a different file.", 422);
  }
}
