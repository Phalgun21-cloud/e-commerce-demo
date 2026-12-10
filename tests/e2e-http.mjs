// Black-box HTTP checks against a running server: BASE=http://localhost:3100 node tests/e2e-http.mjs
// Sessions are created directly in the DB so admin/staff/customer page gates can be exercised without a browser.
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";

const BASE = process.env.BASE || "http://localhost:3300";
const db = new DatabaseSync(process.env.DATABASE_PATH || "./data/adaa.db");
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + extra}`); };

function sessionFor(email) {
  const u = db.prepare("SELECT id FROM users WHERE email=?").get(email);
  const token = crypto.randomBytes(24).toString("base64url");
  db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").run(crypto.createHash("sha256").update(token).digest("hex"), u.id, new Date(Date.now() + 3600e3).toISOString());
  return `ak_session=${token}`;
}
const get = (p, cookie) => fetch(BASE + p, { redirect: "manual", headers: cookie ? { cookie } : {} });
const post = (p, body, extra = {}) => fetch(BASE + p, { method: "POST", headers: { "content-type": "application/json", ...extra }, body: JSON.stringify(body) });

const v = db.prepare("SELECT v.id FROM variants v JOIN products p ON p.id=v.product_id WHERE v.stock>10 AND p.price<=7000 ORDER BY v.id LIMIT 1").get().id;
const addr = { line1: "12 MG Road", line2: "", city: "Pune", state: "Maharashtra", pin: "411004" };
const stock = () => db.prepare("SELECT stock FROM variants WHERE id=?").get(v).stock;
const form = (extra = {}) => ({ items: [{ variantId: v, qty: 2 }], name: "E2E Tester", email: "e2e@example.com", phone: "9876543210", address: addr, method: "cod", coupon: "", idemKey: crypto.randomUUID(), ...extra });

// --- customer journey: COD
const s0 = stock();
let r = await post("/api/checkout", form({ total: 1, price: 1 }));
let cod = await r.json();
ok("COD checkout succeeds", r.status === 200 && cod.number, JSON.stringify(cod));
ok("stock decremented by 2", stock() === s0 - 2);
r = await get(`/order-success?o=${cod.number}&t=${cod.token}`);
ok("order-success opens with correct token", r.status === 200);
r = await get(`/order-success?o=${cod.number}&t=wrongtoken`);
ok("order-success 404 with wrong token", r.status === 404);
r = await get(`/track-order?number=${cod.number}&contact=other@example.com`);
ok("tracking rejects wrong contact", (await r.text()).includes("could not find"));
r = await get(`/track-order?number=${cod.number}&contact=e2e@example.com`);
ok("tracking accepts matching email", (await r.text()).toLowerCase().includes("pending"));

// --- duplicate submit
const dupBody = form();
const [d1, d2] = await Promise.all([post("/api/checkout", dupBody), post("/api/checkout", dupBody)]);
const [j1, j2] = [await d1.json(), await d2.json()];
ok("duplicate checkout returns the same order", j1.number === j2.number);

// --- validation / tampering
r = await post("/api/checkout", form({ phone: "12345" })); ok("bad phone rejected", r.status === 400);
r = await post("/api/checkout", form({ coupon: "NOPE" })); ok("invalid coupon rejected", r.status === 400);
r = await post("/api/checkout", form({ coupon: "OLDSALE" })); ok("expired coupon rejected", r.status === 400);
r = await post("/api/checkout", form({ coupon: "USEDUP" })); ok("used-up coupon rejected", r.status === 400);
r = await post("/api/checkout", form({ items: [{ variantId: v, qty: 500 }] })); ok("absurd quantity rejected", r.status === 400);
r = await post("/api/checkout", form({ address: { ...addr, pin: "000000" } })); ok("unserviceable PIN rejected", r.status === 400);
r = await post("/api/checkout", form(), { origin: "https://evil.example" }); ok("cross-origin checkout blocked", r.status === 403);

// --- online payment
r = await post("/api/checkout", form({ method: "online" }));
const on = await r.json();
ok("online checkout returns gateway order", r.status === 200 && on.gateway?.orderId?.startsWith("order_mock_"));
r = await post("/api/payments/verify", { gatewayOrderId: on.gateway.orderId, paymentId: "pay_fake", signature: "00".repeat(32) });
ok("forged payment signature rejected", r.status === 400);
r = await post("/api/payments/simulate", { gatewayOrderId: on.gateway.orderId, outcome: "failure" });
ok("simulated failure leaves order unpaid", db.prepare("SELECT payment_status FROM orders WHERE number=?").get(on.number).payment_status === "failed");
r = await post("/api/payments/simulate", { gatewayOrderId: on.gateway.orderId, outcome: "success" });
const row = db.prepare("SELECT payment_status, status FROM orders WHERE number=?").get(on.number);
ok("simulated success verifies and confirms order", r.status === 200 && row.payment_status === "paid" && row.status === "confirmed", JSON.stringify(row));

// --- access control
const adminC = sessionFor("owner@example.com"), staffC = sessionFor("staff@example.com"), custC = sessionFor("aanya.sharma@example.com");
for (const p of ["/admin", "/admin/orders", "/admin/products", "/admin/settings"]) {
  r = await get(p); ok(`anonymous blocked from ${p}`, r.status === 307 && r.headers.get("location").includes("/admin/login"));
}
r = await get("/admin", custC); ok("customer blocked from /admin", r.status === 307);
r = await get("/admin", adminC); ok("admin sees dashboard", r.status === 200 && (await r.text()).includes("Revenue"));
r = await get("/admin/orders", staffC); ok("staff sees orders", r.status === 200);
r = await get("/admin/settings", staffC); ok("staff blocked from settings", r.status === 307);
r = await get("/admin/products", staffC); ok("staff blocked from products", r.status === 307);
r = await get("/admin", staffC); const html = await r.text(); ok("staff dashboard hides revenue", r.status === 200 && !html.includes(">Revenue<"));
r = await get("/account", custC); const acct = await r.text();
const other = db.prepare("SELECT o.number FROM orders o JOIN users u ON u.id=o.user_id WHERE u.email<>'aanya.sharma@example.com' LIMIT 1").get().number;
ok("customer account lists own orders only", r.status === 200 && !acct.includes(other));
r = await get(`/order-success?o=${other}&t=guess`, custC); ok("customer cannot open another order by guessing", r.status === 404);
r = await get("/api/quote"); ok("GET on POST-only API is not 200", r.status !== 200);

// --- image upload (admin only) and new public routes
const { default: sharp } = await import("sharp");
const upload = (bytes, type, cookie, name = "x.png") => { const fd = new FormData(); fd.append("file", new Blob([bytes], { type }), name); return fetch(BASE + "/api/admin/upload", { method: "POST", body: fd, headers: cookie ? { cookie } : {} }); };
const goodPng = await sharp({ create: { width: 64, height: 48, channels: 3, background: "#b5532f" } }).png().toBuffer();
r = await upload(goodPng, "image/png", null); ok("upload rejected when not signed in (401)", r.status === 401);
r = await upload(goodPng, "image/png", staffC); ok("upload rejected for staff (403)", r.status === 403);
r = await upload(goodPng, "image/png", custC); ok("upload rejected for customers (403)", r.status === 403);
r = await upload(Buffer.from("GIF89a fake"), "image/gif", adminC, "x.gif"); ok("upload rejects wrong type (415)", r.status === 415);
r = await upload(Buffer.from("<svg onload=alert(1)></svg>"), "image/png", adminC); ok("upload rejects spoofed content (415)", r.status === 415);
const huge = Buffer.alloc(5 * 1024 * 1024 + 10); goodPng.copy(huge);
r = await upload(huge, "image/png", adminC); ok("upload rejects files over 5 MB (413)", r.status === 413);
r = await fetch(BASE + "/api/admin/upload", { method: "POST", body: new FormData(), headers: { cookie: adminC, origin: "https://evil.example" } }); ok("upload blocks cross-origin requests", r.status === 403);
r = await upload(goodPng, "image/png", adminC); const up = await r.json();
ok("admin upload accepted and re-encoded to WebP", r.status === 200 && /^\/uploads\/products\/[a-f0-9]{24}\.webp$/.test(up.src) && up.w === 64, JSON.stringify(up));
r = await get(up.src); ok("uploaded image is served as WebP", r.status === 200 && r.headers.get("content-type") === "image/webp");
r = await get("/uploads/products/..%2F..%2Fatelier.db"); ok("upload route refuses traversal names", r.status === 404);
r = await get("/api/products/olive-field-jacket"); const pj = await r.json();
ok("quick-view product API returns variants and images", r.status === 200 && pj.variants.length > 0 && pj.images[0].src.startsWith("/images/products/"));
r = await get("/api/products/nope"); ok("quick-view API 404 for unknown product", r.status === 404);
r = await get("/api/products?category=skirts"); ok("shop load-more API filters by category", r.status === 200 && (await r.json()).products.every((p) => p.category_slug === "skirts"));
r = await get("/admin/orders/board", staffC); ok("staff can open the fulfilment board", r.status === 200 && (await r.text()).includes("Fulfilment board"));
r = await get("/admin/orders/board"); ok("anonymous blocked from the fulfilment board", r.status === 307);
const anyOrder = db.prepare("SELECT id FROM orders LIMIT 1").get().id;
r = await get(`/admin/orders/${anyOrder}/print?doc=invoice`, staffC); ok("printable invoice renders, labelled demo", r.status === 200 && (await r.text()).includes("Demo document"));
r = await get("/"); const home = await r.text(); ok("home serves self-hosted photos, no hotlinks", home.includes("/_next/image?url=%2Fimages%2Fhero%2Fhero.webp") && !home.includes("images.unsplash.com"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
