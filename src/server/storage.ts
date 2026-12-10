import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

export const UPLOAD_DIR = () => process.env.UPLOAD_DIR || (process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME
  ? path.join(os.tmpdir(), "uploads", "products")
  : path.join(/* turbopackIgnore: true */ process.cwd(), "data", "uploads", "products"));
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type UploadCheck = { ok: true; type: (typeof ALLOWED_TYPES)[number] } | { ok: false; status: number; error: string };

/** Detect the real type from the file's first bytes; never trust the filename or the declared type alone. */
export function sniffImageType(b: Uint8Array): (typeof ALLOWED_TYPES)[number] | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return "image/png";
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export function checkUpload(bytes: Uint8Array, declaredType: string): UploadCheck {
  if (bytes.length === 0) return { ok: false, status: 400, error: "The file is empty." };
  if (bytes.length > MAX_UPLOAD_BYTES) return { ok: false, status: 413, error: "Images must be 5 MB or smaller." };
  if (!(ALLOWED_TYPES as readonly string[]).includes(declaredType)) return { ok: false, status: 415, error: "Only JPEG, PNG or WebP images are allowed." };
  const real = sniffImageType(bytes);
  if (!real) return { ok: false, status: 415, error: "This file is not a valid JPEG, PNG or WebP image." };
  return { ok: true, type: real };
}

export interface StoredImage { src: string; w: number; h: number }

/** Storage backends. Swap LocalDiskStorage for a cloud adapter in production (see README). */
export interface StorageProvider {
  name: string;
  /** Persist an already re-encoded WebP image and return its public URL. */
  put(webp: Buffer, meta: { w: number; h: number }): Promise<StoredImage>;
}

export class LocalDiskStorage implements StorageProvider {
  name = "local";
  // Stored outside public/: Next only serves public files that existed at build time, so uploads are
  // streamed by app/uploads/products/[name]/route.ts instead.
  dir: string; urlBase: string;
  constructor(dir = UPLOAD_DIR(), urlBase = "/uploads/products") { this.dir = dir; this.urlBase = urlBase; }
  async put(webp: Buffer, meta: { w: number; h: number }): Promise<StoredImage> {
    await fs.mkdir(this.dir, { recursive: true });
    const name = `${crypto.randomBytes(12).toString("hex")}.webp`; // random name: no user-controlled paths
    await fs.writeFile(path.join(this.dir, name), webp, { flag: "wx" });
    return { src: `${this.urlBase}/${name}`, ...meta };
  }
}

/**
 * Production stub. Implement with the provider SDK (Cloudinary upload_stream, or S3 PutObject + CDN URL)
 * and return the CDN URL. Remember to add the host to next.config images.remotePatterns and to SAFE_SRC.
 */
export class CloudStorageStub implements StorageProvider {
  name = "cloud-stub";
  async put(): Promise<StoredImage> { throw new Error("Cloud storage is not configured. Set STORAGE_PROVIDER=local or implement CloudStorageStub."); }
}

export const storage = (): StorageProvider => (process.env.STORAGE_PROVIDER === "cloud" ? new CloudStorageStub() : new LocalDiskStorage());

/** Re-encode to WebP (max 1600px), which also strips EXIF/GPS metadata. Rejects files sharp cannot decode. */
export async function reencode(bytes: Uint8Array): Promise<{ webp: Buffer; w: number; h: number }> {
  const sharp = (await import("sharp")).default;
  const out = await sharp(bytes, { limitInputPixels: 40_000_000 }).rotate().resize({ width: 1600, height: 2000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  return { webp: out.data, w: out.info.width, h: out.info.height };
}
