// Records an end-to-end walkthrough video of the store (desktop + mobile) with Playwright.
// Needs: a running seeded server (BASE), CHROME_PATH, ADMIN_PASSWORD and CUSTOMER_PASSWORD.
// Output: ./videos/desktop.webm and ./videos/mobile.webm (combine with ffmpeg).
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.BASE || "http://localhost:3300";
const OUT = "./videos";
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const skipped = [];
async function chapter(name, fn) { try { await fn(); } catch (e) { skipped.push(name); console.log("SKIP", name, String(e.message).split(/\r?\n/)[0]); } }
let orderNo;

/** Big on-screen chapter caption, re-injected after every navigation. */
async function caption(page, title, sub = "") {
  await page.evaluate(([t, s]) => {
    document.getElementById("__cap")?.remove();
    const d = document.createElement("div");
    d.id = "__cap";
    d.style.cssText = "position:fixed;left:24px;bottom:24px;z-index:99999;background:#111;color:#fff;padding:14px 20px;font:600 15px/1.35 Inter,system-ui,sans-serif;border-left:5px solid #c8f169;max-width:520px;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:none;transition:opacity .3s";
    d.innerHTML = `<div style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#c8f169">${t}</div>${s ? `<div style="margin-top:4px;font-weight:500">${s}</div>` : ""}`;
    document.body.appendChild(d);
  }, [title, sub]);
}
async function scrollBy(page, px, steps = 12, pause = 70) {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, px / steps); await wait(pause); }
}
async function scrollToEl(page, locator) {
  await locator.evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "center" }));
  await wait(900);
}
async function go(page, path) { await page.goto(BASE + path, { waitUntil: "networkidle" }); await page.addStyleTag({ content: "html{scroll-behavior:smooth}" }); }

// ---------------- Desktop ----------------
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: OUT, size: { width: 1440, height: 900 } } });
const p = await ctx.newPage();

// 1. Home
await chapter('1. Home', async () => {
await go(p, "/");
await caption(p, "Checkout Clothing Store", "Homepage · cinematic hero slider with shoppable looks");
await wait(2500);
await p.mouse.move(400, 300, { steps: 20 }); await p.mouse.move(1000, 500, { steps: 30 }); await wait(800);
await p.getByRole("region", { name: "Featured drops" }).getByRole("button", { name: "Next slide" }).click(); await wait(2200);
await p.getByRole("region", { name: "Featured drops" }).getByRole("button", { name: "Go to slide 3: The denim edit" }).click(); await wait(2200);
await caption(p, "Shop by category", "Swipeable category strip");
await scrollBy(p, 900); await wait(1500);
await caption(p, "Just dropped", "Tabbed product grid · hover for second image and quick-add sizes");
await scrollToEl(p, p.getByRole("tablist", { name: "Product groups" }));
await p.getByRole("tab", { name: "Bestsellers" }).click(); await wait(1300);
await p.getByRole("tab", { name: "Under ₹1,999" }).click(); await wait(1300);
await p.getByRole("tab", { name: "New in" }).click(); await wait(800);
const card = p.locator("#tabpanel article").first();
await card.hover(); await wait(1800);
await caption(p, "Shop the vibe", "Curated collections");
await scrollToEl(p, p.getByRole("heading", { name: "Shop the vibe" })); await wait(1500);
await scrollBy(p, 700); await wait(1200);
await caption(p, "Campaign + cult favourites", "Parallax campaign banner and a product carousel");
await scrollToEl(p, p.getByRole("heading", { name: "The cult favourites." }));
const car = p.getByRole("region", { name: "Cult favourites" });
await car.getByRole("button", { name: /next/i }).first().click().catch(() => {}); await wait(900);
await car.getByRole("button", { name: /next/i }).first().click().catch(() => {}); await wait(1200);
await caption(p, "Shop the look", "Tap a hotspot, pick a size and add each piece");
await scrollToEl(p, p.getByRole("heading", { name: "Shop the look." }));
await scrollBy(p, 250);
await p.getByRole("button", { name: /^Show / }).nth(1).hover(); await wait(1200);
await p.getByRole("button", { name: "Look 02" }).click(); await wait(1500);
await p.getByRole("button", { name: /^Show / }).first().click(); await wait(800);
const sel = p.locator('select[id^="stl-"]').first();
await sel.selectOption({ index: 2 }); await wait(500);
await sel.locator("xpath=ancestor::li").getByRole("button", { name: /Add/ }).click(); await wait(1800);
await caption(p, "Trust, community, newsletter", "Service promises, #WearCheckout gallery, first-access signup");
await scrollToEl(p, p.getByRole("region", { name: "Why shop with us" })); await wait(1800);
await scrollBy(p, 900); await wait(1800);
});

// 2. Search
await chapter('2. Search', async () => {
await go(p, "/");
await caption(p, "Search", "Full-screen search with live suggestions");
await p.getByRole("button", { name: "Search" }).click(); await wait(700);
await p.getByLabel("Search products").pressSequentially("hoodie", { delay: 140 });
await p.getByRole("list", { name: "Suggested products" }).waitFor(); await wait(1800);
await p.getByLabel("Search products").press("Enter");
await p.waitForURL(/\/search/); await p.waitForLoadState("networkidle");
await caption(p, "Search results", "Matching products");
await wait(2000);
});

// 3. Collection: category chips, filters, sort
await chapter('3. Collection: category chips, filters, sort', async () => {
await go(p, "/collections/all");
await caption(p, "Shop all", "Category chips, filters and sorting");
await wait(1500);
await p.getByRole("navigation", { name: "Categories" }).getByRole("link", { name: /Jackets/ }).click();
await p.waitForURL(/jackets/); await p.waitForLoadState("networkidle");
await caption(p, "Category: Jackets", "One tap to switch category");
await wait(1800);
await go(p, "/collections/western");
await caption(p, "Filters", "Filter by price and sort by price low to high");
await p.getByLabel("Category").selectOption("denim").catch(() => {}); await wait(600);
await p.getByRole("button", { name: "Apply" }).click().catch(() => {});
await p.waitForLoadState("networkidle"); await wait(1500);
await p.goto(BASE + "/collections/western?sort=price-asc", { waitUntil: "networkidle" });
await caption(p, "Sorted by price", "Low to high");
await scrollBy(p, 600); await wait(1500);
});

// 4. Product page
await chapter('4. Product page', async () => {
await go(p, "/products/oversized-biker-jacket");
await caption(p, "Product page", "Gallery, sizes, delivery check, details");
await wait(1800);
await p.getByRole("button", { name: "Show image 2" }).click().catch(() => {}); await wait(1200);
await p.getByRole("button", { name: "Open full-screen gallery" }).click().catch(() => {}); await wait(1500);
await p.keyboard.press("ArrowRight"); await wait(900); await p.keyboard.press("Escape"); await wait(700);
const pin = p.getByLabel(/PIN/i).first();
if (await pin.count()) { await pin.pressSequentially("411004", { delay: 90 }); await p.getByRole("button", { name: /Check/i }).first().click().catch(() => {}); await wait(1500); }
await caption(p, "Add to bag", "Choose a size and add · animated bag drawer");
const sizeBtn = p.locator('[role="radiogroup"] button:not([disabled]), [role="radiogroup"] [role="radio"]:not([aria-disabled="true"])').nth(1);
if (await sizeBtn.count()) { await sizeBtn.click(); await wait(500); }
await p.getByRole("button", { name: "Add to bag", exact: true }).click();
await p.getByRole("dialog", { name: "Shopping bag" }).waitFor(); await wait(2200);
await p.keyboard.press("Escape"); await wait(600);
await p.getByRole("button", { name: /Add .* to wishlist/ }).first().click().catch(() => {}); await wait(900);
await scrollBy(p, 1400, 16); await wait(1500);
});

// 5. Cart
await chapter('5. Cart', async () => {
await go(p, "/cart");
await caption(p, "Bag", "Change size or quantity, free-shipping progress");
await wait(2000);
await p.getByRole("button", { name: /Increase quantity/ }).first().click().catch(() => {}); await wait(1200);
await p.getByRole("button", { name: /Decrease quantity/ }).first().click().catch(() => {}); await wait(1200); // stay under the COD limit
});

// 6. Checkout (Cash on delivery: no payment is simulated)
await chapter('6. Checkout (Cash on delivery: no payment is simulated)', async () => {
await go(p, "/checkout");
await caption(p, "Checkout", "Contact, address, delivery, coupon and payment method");
await p.getByLabel("Full name").pressSequentially("Riya Mehta", { delay: 60 });
await p.locator("#email").pressSequentially("riya.demo@example.com", { delay: 30 });
await p.getByLabel("Mobile number").pressSequentially("9876543210", { delay: 40 });
await p.getByLabel("Address", { exact: true }).pressSequentially("12 Lake View Road", { delay: 35 });
await p.getByLabel("PIN code").pressSequentially("411004", { delay: 60 });
await p.getByLabel("City").fill("Pune");
await p.getByLabel("State").selectOption("Maharashtra"); await wait(800);
await p.getByLabel("Coupon code").pressSequentially("WELCOME10", { delay: 80 });
await p.getByRole("button", { name: "Apply" }).click();
await p.getByText("Coupon WELCOME10 applied").waitFor(); await wait(1500);
await caption(p, "Payment", "Cash on delivery for this demo (Razorpay runs in test mode only)");
const cod = p.locator("label").filter({ has: p.locator('input[type="radio"]') }).filter({ hasText: "Cash on delivery" }).first();
await scrollToEl(p, cod); await cod.click(); await wait(1200);
await p.getByRole("button", { name: /Place order/ }).click();
await p.waitForURL("**/order-success**"); await p.waitForLoadState("networkidle");
await caption(p, "Order placed", "Confirmation with order number and timeline");
await wait(2500);
orderNo = (await p.locator("body").innerText()).match(/ADA-\d{4}-\d{6}/)?.[0];
await scrollBy(p, 600); await wait(1500);
});

// 7. Track order
await chapter('7. Track order', async () => {
await go(p, "/track-order");
await caption(p, "Track order", "Order number + email");
await p.locator("#number").pressSequentially(orderNo || "", { delay: 40 });
await p.locator("#contact").pressSequentially("riya.demo@example.com", { delay: 25 });
await p.getByRole("button", { name: "Track" }).click(); await p.waitForLoadState("networkidle"); await wait(2500);
});

// 8. Customer account
await chapter('8. Customer account', async () => {
await go(p, "/account");
await caption(p, "Customer account", "Sign in to see orders, profile and addresses");
await p.locator("#email").first().pressSequentially("aanya.sharma@example.com", { delay: 30 });
await p.locator("#password").first().fill(process.env.CUSTOMER_PASSWORD || "");
await p.getByRole("button", { name: "Sign in" }).first().click();
await p.waitForLoadState("networkidle"); await wait(2500);
await scrollBy(p, 500); await wait(1500);
await go(p, "/wishlist");
await caption(p, "Wishlist", "Saved items, move to bag");
await wait(2200);
});

// 9. Admin
await chapter('9. Admin', async () => {
await go(p, "/admin/login");
await caption(p, "Admin panel", "Staff sign in");
await p.getByLabel("Email").fill("owner@example.com");
await p.getByLabel("Password").fill(process.env.ADMIN_PASSWORD || "");
await p.getByRole("button", { name: "Sign in" }).click();
await p.locator("h1", { hasText: "Overview" }).waitFor();
await caption(p, "Dashboard", "Revenue, orders, customers, bestsellers, low stock");
await wait(2000); await scrollBy(p, 900, 14); await wait(1500);
for (const [path, t, s] of [
  ["/admin/orders", "Orders", "Search, filter and open any order"],
  ["/admin/orders/board", "Fulfilment board", "Drag orders through packing and shipping"],
  ["/admin/products", "Products", "Catalogue management"],
  ["/admin/inventory", "Inventory", "Variant stock and low-stock alerts"],
  ["/admin/coupons", "Coupons", "Create and manage discount codes"],
  ["/admin/customers", "Customers", "Customer list and order history"],
  ["/admin/content", "Content", "Homepage text, announcement bar, gallery"],
  ["/admin/settings", "Settings", "Store, shipping, COD and payment settings"],
]) {
  await go(p, path); await caption(p, t, s); await wait(1800); await scrollBy(p, 500); await wait(900);
}
await go(p, "/admin/products");
const edit = p.locator("a[href^='/admin/products/']").filter({ hasNotText: /new/i }).first();
if (await edit.count()) { await edit.click(); await p.waitForLoadState("networkidle"); await caption(p, "Edit product", "Images, variants, sizes, colours, pricing, stock"); await wait(1800); await scrollBy(p, 1200, 16); await wait(1200); }
});
await ctx.close();

// ---------------- Mobile ----------------
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, recordVideo: { dir: OUT, size: { width: 390, height: 844 } } });
const mp = await m.newPage();
await chapter("Mobile", async () => {
await go(mp, "/");
await caption(mp, "Mobile", "App-like layout with bottom tab bar");
await wait(2500);
await scrollBy(mp, 900); await wait(1200); await scrollBy(mp, 900); await wait(1200);
await mp.getByRole("button", { name: "Open menu" }).click(); await wait(1500);
await caption(mp, "Mobile menu", "Full-screen navigation");
await wait(1200);
await mp.getByRole("button", { name: "Close menu" }).click(); await wait(600);
await mp.getByRole("navigation", { name: "Quick navigation" }).getByRole("link", { name: "Shop" }).click();
await mp.waitForLoadState("networkidle");
await caption(mp, "Mobile shop", "Category chips and filter drawer");
await wait(1500); await scrollBy(mp, 700); await wait(1500);
await go(mp, "/products/heavyweight-oversized-tee-black");
await caption(mp, "Mobile product page", "Sticky add-to-bag bar");
await wait(1500); await scrollBy(mp, 900); await wait(2000);
});
await m.close();
await browser.close();
console.log("order", orderNo, "skipped:", skipped);
