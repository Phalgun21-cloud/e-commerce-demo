// Full-page screenshots at 390 / 768 / 1440 for visual review.
// Usage: BASE=http://localhost:3100 CHROME_PATH=... [ADMIN_PASSWORD=...] node scripts/screens.mjs [out=docs/screens] [pages=home,shop,...]
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.BASE || "http://localhost:3300";
const OUT = process.argv[2] || "docs/screens";
const ONLY = (process.argv[3] || "").split(",").filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const PAGES = {
  home: "/", shop: "/collections", product: "/products/marigold-zari-lehenga", cart: "/cart", checkout: "/checkout",
  "admin-overview": "/admin", "admin-orders": "/admin/orders", "admin-board": "/admin/orders/board", "admin-product": "/admin/products/1",
};
const widths = [390, 768, 1440];
const errors = [];

async function prepare(page, name) {
  if (["cart", "checkout"].includes(name)) {
    await page.goto(BASE + "/products/marigold-zari-lehenga");
    await page.evaluate(() => localStorage.setItem("ak_cart", JSON.stringify([{ variantId: 1, qty: 1 }, { variantId: 6, qty: 2 }])));
  }
}
let adminCookies = null;
if (process.env.ADMIN_PASSWORD) {
  const c = await browser.newContext(); const p = await c.newPage();
  await p.goto(BASE + "/admin/login"); await p.locator("#email").fill(process.env.ADMIN_EMAIL || "owner@example.com");
  await p.getByLabel("Password").fill(process.env.ADMIN_PASSWORD); await p.getByRole("button", { name: "Sign in" }).click();
  await p.waitForURL("**/admin"); adminCookies = await c.cookies(); await c.close();
}
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 }, reducedMotion: "reduce" });
  if (adminCookies) await ctx.addCookies(adminCookies);
  await ctx.addInitScript(() => { try { localStorage.setItem("ak_wa_tip", "1"); } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${w} ${e}`));
  for (const [name, path] of Object.entries(PAGES)) {
    if (ONLY.length && !ONLY.includes(name)) continue;
    if (name.startsWith("admin") && !adminCookies) continue;
    await prepare(page, name);
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    // Scroll through so lazy images and reveals load, then return to top.
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) errors.push(`${name}@${w}: horizontal overflow ${overflow}px`);
    await page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: true });
  }
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join("\n") : "no page errors, no horizontal overflow");
