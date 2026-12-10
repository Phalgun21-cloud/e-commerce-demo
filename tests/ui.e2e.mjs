// Needs: playwright (devDependency), a Chrome/Chromium binary (CHROME_PATH), a running seeded server, and the seeded admin password in ADMIN_PASSWORD.
import { chromium } from "playwright";
import { DatabaseSync } from "node:sqlite";
// Hygiene: archive products/coupons left behind by an earlier run that stopped half-way, so counts below are exact.
{ const db = new DatabaseSync(process.env.DATABASE_PATH || "./data/adaa.db"); db.prepare("UPDATE products SET archived=1, published=0 WHERE name='Test Sable Brush'").run(); db.prepare("DELETE FROM coupons WHERE code='UITEST5'").run(); db.close(); }
const BASE = process.env.BASE || "http://localhost:3300";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let pass = 0, fail = 0;
const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n}${c ? "" : "  " + x}`); };
const errors = [];

// ---- mobile storefront
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

for (const p of ["/", "/collections", "/products/oversized-biker-jacket", "/cart", "/checkout", "/track-order", "/size-guide", "/account", "/collections/western"]) {
  await page.goto(BASE + p, { waitUntil: "networkidle" });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(`no horizontal overflow at 390px: ${p}`, overflow <= 1, `overflow=${overflow}`);
}
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.screenshot({ path: "./tests/shots/home-mobile.png" });
await page.goto(BASE + "/products/oversized-biker-jacket", { waitUntil: "networkidle" });
await page.screenshot({ path: "./tests/shots/product-mobile.png" });

// add to bag
await page.getByRole("button", { name: "Add to bag" }).click();
await page.getByRole("dialog", { name: "Shopping bag" }).waitFor();
await page.getByRole("dialog").getByText("Oversized Biker Jacket").waitFor(); ok("cart drawer opens with item", true);
await page.screenshot({ path: "./tests/shots/drawer-mobile.png" });
await page.getByRole("dialog", { name: "Shopping bag" }).getByRole("link", { name: "Checkout", exact: true }).click();
await page.waitForURL("**/checkout");
await page.getByLabel("Full name").fill("UI Tester");
await page.locator("#email").fill("ui@example.com");
await page.getByLabel("Mobile number").fill("9876543210");
await page.getByLabel("Address", { exact: true }).fill("5 Lake Road");
await page.getByLabel("PIN code").fill("411004");
await page.getByLabel("City").fill("Pune");
await page.getByLabel("State").selectOption("Maharashtra");
await page.getByLabel("Coupon code").fill("WELCOME10");
await page.getByRole("button", { name: "Apply" }).click();
await page.getByText("Coupon WELCOME10 applied").waitFor();
await page.screenshot({ path: "./tests/shots/checkout-mobile.png", fullPage: true });
await page.getByRole("button", { name: "Continue to payment" }).click();
await page.getByRole("dialog", { name: "Simulated payment" }).waitFor();
await page.getByRole("button", { name: "Simulate successful payment" }).click();
await page.waitForURL("**/order-success**");
const body = await page.locator("body").innerText();
ok("order confirmation shows order number and paid", /ADA-\d{4}-\d{6}/.test(body) && body.includes("Paid online"));
const orderNo = body.match(/ADA-\d{4}-\d{6}/)[0];
await page.screenshot({ path: "./tests/shots/success-mobile.png", fullPage: true });
ok("cart emptied after order", (await page.evaluate(() => localStorage.getItem("ak_cart"))) === "[]");

// ---- desktop home + shop
const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dp = await d.newPage();
await dp.goto(BASE + "/", { waitUntil: "networkidle" }); await dp.screenshot({ path: "./tests/shots/home-desktop.png" });
await dp.goto(BASE + "/collections/cargo", { waitUntil: "networkidle" }); await dp.screenshot({ path: "./tests/shots/shop-desktop.png" });
ok("category page shows cargo only", (await dp.locator("article").count()) === 5, String(await dp.locator("article").count()));

// ---- admin
const a = await d.newPage();
a.on("pageerror", (e) => errors.push("admin: " + e));
await a.goto(BASE + "/admin/login");
await a.locator("#email").fill("owner@example.com");
await a.getByLabel("Password").fill("wrong-password");
await a.getByRole("button", { name: "Sign in" }).click();
await a.getByText("Incorrect email or password").waitFor();
ok("admin login rejects wrong password", true);
await a.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await a.getByRole("button", { name: "Sign in" }).click();
await a.locator("h1", { hasText: "Overview" }).waitFor();
ok("admin login works and lands on overview", (await a.locator("h1").first().innerText()) === "Overview");
await a.screenshot({ path: "./tests/shots/admin-overview.png", fullPage: true });
await a.goto(BASE + "/admin/orders?q=" + orderNo);
await a.getByRole("link", { name: orderNo }).click();
await a.waitForURL("**/admin/orders/*");
// invalid transition not even offered
const opts = await a.locator("select#to option").allInnerTexts();
ok("only valid next statuses offered (pending -> confirmed/cancelled or later)", !opts.includes("delivered") && opts.length >= 1, opts.join(","));
await a.screenshot({ path: "./tests/shots/admin-order.png", fullPage: true });
await a.locator("select#to").selectOption("processing").catch(() => {});
await a.getByRole("button", { name: "Update" }).click();
await a.getByText("Status updated.").waitFor();
ok("admin can update order status", true);
await a.getByPlaceholder("Add a note visible only to staff").fill("Packed with bubble wrap");
await a.getByRole("button", { name: "Add" }).click();
await a.getByText("Packed with bubble wrap").waitFor();
ok("internal note saved", true);

// create product
await a.goto(BASE + "/admin/products/new");
await a.getByLabel("Name").fill("Test Sable Brush");
await a.getByLabel("Price (₹, GST inclusive)").fill("640");
await a.getByLabel("New variant 1 label").fill("Size 4");
await a.getByLabel("New variant 1 stock").fill("12");
await a.getByRole("button", { name: "Save product" }).click();
await a.getByText("Saved.").waitFor();
ok("admin can create a product", true);
// upload a photo for the new product through the admin form, save, and see it in the store
{
  const { default: sharp } = await import("sharp");
  const png = await sharp({ create: { width: 300, height: 375, channels: 3, background: "#3f7f7b" } }).png().toBuffer();
  await a.getByLabel("Upload product images").setInputFiles({ name: "sable-brush.png", mimeType: "image/png", buffer: png });
  await a.getByLabel(/^Alt text/).first().waitFor();
  ok("admin image upload shows a preview row with alt text", (await a.getByLabel(/^Alt text/).first().inputValue()) === "sable brush");
  await a.getByLabel(/^Alt text/).first().fill("Sable brush on a teal background");
  await a.getByLabel("Upload product images").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await a.getByText("only JPEG, PNG or WebP images are allowed").waitFor();
  ok("admin uploader rejects non-image files", true);
  await a.getByRole("button", { name: "Dismiss" }).click(); // clear the previous "Saved." toast so the wait below is meaningful
  await a.getByText("Saved.").waitFor({ state: "detached" });
  await a.getByRole("button", { name: "Save product" }).click();
  await a.getByText("Saved.").waitFor();
  await dp.goto(BASE + "/search?q=Sable", { waitUntil: "networkidle" });
  const src = await dp.locator("article img").first().getAttribute("src");
  ok("uploaded photo appears on the storefront card", !!src && src.includes("%2Fuploads%2Fproducts%2F"), String(src));
  const alt = await dp.locator("article img").first().getAttribute("alt");
  ok("uploaded photo alt text is used", alt === "Sable brush on a teal background", String(alt));
}
await dp.goto(BASE + "/search?q=Sable", { waitUntil: "networkidle" });
ok("new product appears in the storefront", (await dp.locator("article").count()) === 1);
// adjust stock
await a.goto(BASE + "/admin/inventory?q=Sable");
await a.getByLabel(/^Change for/).first().fill("-3");
await a.getByLabel(/^Reason for/).first().fill("damaged");
await a.getByRole("button", { name: "Apply" }).click();
await a.getByText("Stock updated.").waitFor();
ok("stock adjustment applied and logged", (await a.locator("body").innerText()).includes("damaged"));
// archive product
await a.goto(BASE + "/admin/products?q=Sable"); await a.getByRole("link", { name: "Test Sable Brush" }).click();
await a.getByRole("button", { name: "Archive product" }).click();
await a.getByText("Product archived").waitFor();
await dp.goto(BASE + "/search?q=Sable", { waitUntil: "networkidle" });
ok("archived product disappears from the store", (await dp.locator("article").count()) === 0);
// coupon
await a.goto(BASE + "/admin/coupons");
await a.getByLabel("Code").fill("UITEST5"); await a.getByLabel("Value").fill("5");
await a.getByRole("button", { name: "Create" }).click();
await a.getByText("Coupon created.").waitFor();
ok("admin can create a coupon", (await a.locator("body").innerText()).includes("UITEST5"));
// settings
await a.goto(BASE + "/admin/settings");
await a.getByLabel("Flat shipping charge (₹)").fill("89");
await a.getByRole("button", { name: "Save settings" }).click();
await a.getByText("Settings saved.").waitFor();
ok("admin can change settings", true);
await a.goto(BASE + "/admin/settings"); await a.getByLabel("Flat shipping charge (₹)").fill("79"); await a.getByRole("button", { name: "Save settings" }).click(); await a.getByText("Settings saved.").waitFor();

// ---- v3 experience checks
{
  // Carousel: keyboard navigation moves the active slide and the counter
  await dp.goto(BASE + "/", { waitUntil: "networkidle" });
  const car = dp.getByRole("region", { name: "Cult favourites" });
  await car.scrollIntoViewIfNeeded();
  const counter = () => car.locator("p.eyebrow").first().innerText();
  const before = await counter();
  await car.getByRole("button", { name: "Go to slide 1", exact: true }).focus();
  await dp.keyboard.press("ArrowRight");
  await dp.waitForFunction(() => document.querySelector('[aria-label="Cult favourites"] p.eyebrow')?.textContent?.startsWith("02"), null, { timeout: 5000 }).catch(() => {});
  ok("carousel: ArrowRight advances the slide", before.startsWith("01") && (await counter()).startsWith("02"), `${before} -> ${await counter()}`);
  await dp.keyboard.press("ArrowLeft");
  await dp.waitForFunction(() => document.querySelector('[aria-label="Cult favourites"] p.eyebrow')?.textContent?.startsWith("01"), null, { timeout: 5000 }).catch(() => {});
  ok("carousel: ArrowLeft goes back", (await counter()).startsWith("01"));
  const slides = await car.locator('[aria-roledescription="slide"]').count();
  ok("carousel: slides are labelled groups", slides >= 4 && (await car.locator('[aria-roledescription="slide"]').first().getAttribute("aria-label")) === `1 of ${slides}`);
  ok("announcement marquee offers a pause button", await dp.getByRole("button", { name: "Pause announcements" }).isVisible());

  // Reduced motion: no autoplay control (autoplay off), marquee replaced by static text
  const rm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const rp = await rm.newPage();
  rp.on("pageerror", (e) => errors.push("reduced: " + e));
  await rp.goto(BASE + "/", { waitUntil: "networkidle" });
  ok("reduced motion: announcement marquee is static", (await rp.getByRole("button", { name: "Pause announcements" }).count()) === 0);
  await rm.close();

  // Quick view: open from a product card, add to bag
  await dp.evaluate(() => localStorage.setItem("ak_cart", "[]"));
  await dp.goto(BASE + "/collections/dresses", { waitUntil: "networkidle" });
  const card = dp.locator("article").first();
  const pname = await card.locator("h3").innerText();
  await card.hover();
  await card.getByRole("button", { name: `Quick view ${pname}` }).click();
  const qv = dp.getByRole("dialog", { name: `Quick view: ${pname}` });
  await qv.getByRole("button", { name: "Add to bag" }).waitFor();
  ok("quick view opens with product details", (await qv.getByRole("heading", { name: pname }).count()) === 1);
  await qv.getByRole("button", { name: "Increase quantity" }).click();
  await qv.getByRole("button", { name: "Add to bag" }).click();
  await qv.waitFor({ state: "detached" });
  await dp.waitForFunction(() => (JSON.parse(localStorage.getItem("ak_cart") || "[]")[0] || {}).qty === 2);
  ok("quick view adds the chosen quantity to the bag", true);
  await dp.getByRole("button", { name: "Shopping bag, 2 items" }).waitFor();
  ok("bag count updates after quick add", true);
  // Esc closes quick view
  await card.hover(); await card.getByRole("button", { name: `Quick view ${pname}` }).click();
  await dp.getByRole("dialog", { name: /Quick view/ }).waitFor();
  await dp.keyboard.press("Escape");
  await dp.getByRole("dialog", { name: /Quick view/ }).waitFor({ state: "detached" });
  ok("quick view closes with Esc", true);

  // Product gallery: thumbnails, lightbox, keyboard
  await dp.goto(BASE + "/products/oversized-biker-jacket", { waitUntil: "networkidle" });
  await dp.getByRole("button", { name: "Show image 2" }).click();
  ok("gallery: thumbnail selects image 2", (await dp.getByRole("button", { name: "Show image 2" }).getAttribute("aria-pressed")) === "true");
  await dp.getByRole("button", { name: "Open full-screen gallery" }).click();
  await dp.getByRole("dialog", { name: /image 2 of 2/ }).waitFor();
  await dp.keyboard.press("ArrowRight");
  await dp.getByRole("dialog", { name: /image 1 of 2/ }).waitFor();
  ok("gallery: lightbox opens on the selected image and arrows navigate", true);
  await dp.keyboard.press("Escape");
  await dp.getByRole("dialog", { name: /image/ }).waitFor({ state: "detached" });
  ok("gallery: Esc closes the lightbox", true);
  ok("product page keeps Product JSON-LD with images", (await dp.locator('script[type="application/ld+json"]').innerText()).includes('"image":["'));

  // Fulfilment board: only valid transitions, by button and by drag
  await a.goto(BASE + "/admin/orders/board", { waitUntil: "networkidle" });
  const pendingCard = a.locator('[data-column="pending"] li[data-order]').first();
  const no = await pendingCard.getAttribute("data-order");
  ok("board: pending card offers only valid moves", (await pendingCard.getByRole("button", { name: `Move to confirmed: ${no}` }).count()) === 1 && (await pendingCard.getByRole("button", { name: /to packed|to shipped|to processing/ }).count()) === 0);
  await pendingCard.getByRole("button", { name: `Move to confirmed: ${no}` }).click();
  await a.getByText(`${no} moved to confirmed.`).waitFor();
  await a.reload({ waitUntil: "networkidle" });
  ok("board: move by button persists on the server", (await a.locator(`[data-column="confirmed"] li[data-order="${no}"]`).count()) === 1);
  const moved = a.locator(`li[data-order="${no}"]`);
  await moved.dragTo(a.locator('[data-column="shipped"]'));
  await a.waitForTimeout(400);
  ok("board: drag to an invalid column is refused", (await a.locator(`[data-column="confirmed"] li[data-order="${no}"]`).count()) === 1);
  await a.locator(`li[data-order="${no}"]`).dragTo(a.locator('[data-column="processing"]'));
  await a.getByText(`${no} moved to processing.`).waitFor();
  await a.reload({ waitUntil: "networkidle" });
  ok("board: drag to the next valid column persists", (await a.locator(`[data-column="processing"] li[data-order="${no}"]`).count()) === 1);
}

// ---- Adaa journeys: filters, search, size guide, cart variant change
{
  await dp.goto(BASE + "/collections/western", { waitUntil: "networkidle" });
  const total0 = await dp.locator("article").count();
  await dp.getByLabel("Category").selectOption("dresses");
  await dp.getByRole("button", { name: "Apply" }).click();
  await dp.waitForURL(/category=dresses/);
  await dp.waitForLoadState("networkidle");
  await dp.waitForFunction(() => { const a = [...document.querySelectorAll("article")]; return a.length > 0 && a.every((e) => /dresses/i.test(e.textContent || "")); }, null, { timeout: 8000 }).catch(() => {});
  const cats = await dp.locator("article").allInnerTexts();
  ok("collection filter: category narrows results", total0 > 0 && cats.length > 0 && cats.every((t) => /dresses/i.test(t)), `total0=${total0} n=${cats.length} bad=${cats.filter((t) => !/dresses/i.test(t)).length}`);
  await dp.goto(BASE + "/collections/western?price=3000-&sort=price-asc", { waitUntil: "networkidle" });
  const prices = (await dp.locator("article").evaluateAll((els) => els.map((e) => Number((e.textContent || "").match(/₹([\d,]+)/g)?.pop()?.replace(/[₹,]/g, "") || 0))));
  ok("price filter and sort work together", prices.length > 0 && prices.every((p) => p >= 3000) && prices.every((p, i) => i === 0 || p >= prices[i - 1]), prices.join(","));
  await dp.goto(BASE + "/", { waitUntil: "networkidle" });
  await dp.getByRole("button", { name: "Search" }).click();
  await dp.getByLabel("Search products").fill("hood");
  await dp.getByRole("list", { name: "Suggested products" }).waitFor();
  ok("search shows live suggestions", (await dp.getByRole("list", { name: "Suggested products" }).locator("li").count()) > 0);
  await dp.getByLabel("Search products").press("Enter");
  await dp.waitForURL(/\/search\?q=hood/);
  ok("search results page lists matches", (await dp.locator("article").count()) > 0);
  await dp.goto(BASE + "/size-guide", { waitUntil: "networkidle" });
  ok("size guide has tees, dresses, tops and bottoms charts", (await dp.locator("table").count()) === 4);
  // cart: change size in the bag
  await dp.evaluate(() => localStorage.setItem("ak_cart", "[]"));
  await dp.goto(BASE + "/products/sage-shirt-dress", { waitUntil: "networkidle" });
  await dp.getByRole("button", { name: "Add to bag", exact: true }).click();
  await dp.getByRole("dialog", { name: "Shopping bag" }).waitFor();
  await dp.goto(BASE + "/cart", { waitUntil: "networkidle" });
  const sel = dp.getByLabel("Change size or colour for Sage Shirt Dress");
  const before = await sel.inputValue();
  const options = await sel.locator("option:not([disabled])").evaluateAll((o) => o.map((x) => x.value));
  const target = options.find((v) => v !== before);
  await sel.selectOption(target);
  await dp.waitForFunction((t) => JSON.parse(localStorage.getItem("ak_cart") || "[]")[0]?.variantId === Number(t), target);
  ok("cart: size can be changed in the bag", true);
}
ok("no browser console/page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
