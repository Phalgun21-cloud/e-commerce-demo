// Automated accessibility scan (axe-core, WCAG 2.1 A/AA rules) on key pages at desktop and mobile widths.
// Needs a running server (BASE, default http://localhost:3100), CHROME_PATH, and ADMIN_PASSWORD for admin pages.
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const BASE = process.env.BASE || "http://localhost:3300";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const PAGES = ["/", "/collections", "/products/oversized-biker-jacket", "/cart", "/checkout", "/track-order", "/size-guide", "/admin/login"];
const ADMIN = ["/admin", "/admin/orders", "/admin/orders/board", "/admin/products/1"];
let serious = 0;
const report = [];
async function scan(ctx, path, label) {
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(400);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  serious += bad.length;
  report.push(`${bad.length ? "FAIL" : "PASS"}  ${label} ${path}: ${r.violations.length} violations (${bad.length} serious/critical)${r.violations.length ? " -> " + r.violations.map((v) => `${v.id}[${v.impact}]x${v.nodes.length}`).join(", ") : ""}`);
  if (process.env.VERBOSE) for (const v of bad) for (const n of v.nodes.slice(0, 3)) report.push(`      ${v.id}: ${n.target.join(" ")} :: ${n.failureSummary?.split("\n")[1]?.trim()}`);
  await page.close();
}
for (const [w, h, label] of [[1440, 900, "desktop"], [390, 844, "mobile"]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(() => { try { localStorage.setItem("ak_cart", JSON.stringify([{ variantId: 1, qty: 1 }])); localStorage.setItem("ak_wa_tip", "1"); } catch {} });
  for (const p of PAGES) await scan(ctx, p, label);
  if (process.env.ADMIN_PASSWORD && label === "desktop") {
    const pg = await ctx.newPage();
    await pg.goto(BASE + "/admin/login"); await pg.locator("#email").fill("owner@example.com"); await pg.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
    await pg.getByRole("button", { name: "Sign in" }).click(); await pg.waitForURL("**/admin"); await pg.close();
    for (const p of ADMIN) await scan(ctx, p, "admin");
  }
  await ctx.close();
}
console.log(report.join("\n"));
console.log(`\n${serious} serious/critical violations`);
await browser.close();
process.exit(serious ? 1 : 0);
