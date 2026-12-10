// Image support: migration, getProductImages fallback order, upload validation and re-encoding.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

import fsx from "node:fs";
import pathx from "node:path";
process.env.DATABASE_SEED = "0"; // start empty, not from the demo snapshot
process.env.DATABASE_PATH = pathx.join(fsx.mkdtempSync(pathx.join(os.tmpdir(), "akimg-")), "test.db");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ak-uploads-"));
process.env.UPLOAD_DIR = tmp;
const { all } = await import("../src/server/db.ts");
const { getProductImages, parseImages, SAFE_SRC } = await import("../src/server/images.ts");
const { checkUpload, sniffImageType, reencode, LocalDiskStorage, MAX_UPLOAD_BYTES } = await import("../src/server/storage.ts");

const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#b5532f" } }).png().toBuffer();
const jpgWithExif = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#3f7f7b" } })
  .jpeg().withMetadata({ exif: { IFD0: { Copyright: "secret-owner", Artist: "someone" } } }).toBuffer();
const webp = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#fff" } }).webp().toBuffer();

test("migration adds products.images (idempotent)", async () => {
  const cols = (await all<{ name: string }>("PRAGMA table_info(products)")).map((c) => c.name);
  assert.ok(cols.includes("images"));
});

test("getProductImages: saved images that exist on disk come first", () => {
  const raw = JSON.stringify([{ src: "/images/products/olive-field-jacket-2.webp", alt: "second" }, { src: "/images/products/does-not-exist-1.webp", alt: "missing" }]);
  const r = getProductImages("olive-field-jacket", raw);
  assert.equal(r.length, 1, "missing files are dropped, never shown broken");
  assert.equal(r[0].alt, "second");
  assert.ok(r[0].blur?.startsWith("data:image/webp;base64,"), "bundled photos carry a blur placeholder");
  assert.ok(r[0].w > 0 && r[0].h > 0);
});

test("getProductImages: falls back to <slug>-N files on disk, then to [] (generated art)", () => {
  const files = getProductImages("olive-field-jacket", "[]", "Gouache");
  assert.deepEqual(files.map((f) => f.src), ["/images/products/olive-field-jacket-1.webp", "/images/products/olive-field-jacket-2.webp"]);
  assert.deepEqual(getProductImages("no-such-product", "[]"), []);
  assert.deepEqual(getProductImages("no-such-product", "not json"), []);
});

test("image paths: remote URLs and traversal are never accepted", () => {
  for (const bad of ["https://evil.example/x.jpg", "/images/products/../../etc/passwd", "/images/hero/hero-studio.webp", "//cdn/x.webp", "/uploads/products/UPPER.webp"]) assert.equal(SAFE_SRC.test(bad), false, bad);
  assert.equal(SAFE_SRC.test("/uploads/products/abc123.webp"), true);
  assert.deepEqual(getProductImages("x", JSON.stringify([{ src: "https://evil.example/x.jpg", alt: "" }])), []);
  assert.deepEqual(parseImages('[{"src":1},{"src":"/a"}]').map((i) => i.src), ["/a"]);
});

test("upload validation: accepts real JPEG/PNG/WebP", () => {
  assert.equal(sniffImageType(png), "image/png");
  assert.equal(sniffImageType(jpgWithExif), "image/jpeg");
  assert.equal(sniffImageType(webp), "image/webp");
  assert.deepEqual(checkUpload(png, "image/png"), { ok: true, type: "image/png" });
});

test("upload validation: rejects wrong type, spoofed content, empty and oversized files", () => {
  const gif = Buffer.from("GIF89a....");
  assert.equal((checkUpload(gif, "image/gif") as { status: number }).status, 415);
  const fake = Buffer.from("<svg onload=alert(1)>");
  const r = checkUpload(fake, "image/png");
  assert.equal(r.ok, false); assert.equal((r as { status: number }).status, 415, "declared PNG but bytes are not an image");
  assert.equal((checkUpload(new Uint8Array(0), "image/png") as { status: number }).status, 400);
  const big = new Uint8Array(MAX_UPLOAD_BYTES + 1); big.set(png.subarray(0, 8));
  assert.equal((checkUpload(big, "image/png") as { status: number }).status, 413);
});

test("re-encode to WebP strips EXIF metadata; local storage uses random names", async () => {
  assert.ok((await sharp(jpgWithExif).metadata()).exif, "fixture has EXIF");
  const out = await reencode(jpgWithExif);
  const m = await sharp(out.webp).metadata();
  assert.equal(m.format, "webp");
  assert.equal(m.exif, undefined, "EXIF removed");
  assert.equal(out.w, 40);
  const stored = await new LocalDiskStorage(tmp).put(out.webp, { w: out.w, h: out.h });
  assert.match(stored.src, /^\/uploads\/products\/[a-f0-9]{24}\.webp$/);
  assert.ok(fs.existsSync(path.join(tmp, path.basename(stored.src))));
  assert.equal(getProductImages("any", JSON.stringify([{ src: stored.src, alt: "upload", w: 40, h: 30 }]))[0].src, stored.src, "uploaded files resolve from the upload dir");
  await assert.rejects(reencode(Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01])), "corrupt image rejected");
});
