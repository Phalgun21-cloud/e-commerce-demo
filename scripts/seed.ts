// Demo data seed. Resets all data, then inserts products, customers, orders and coupons.
// Usage: npm run seed   (ADMIN_EMAIL / ADMIN_PASSWORD optional; random password printed if unset)
import { db, run, tx, one } from "../src/server/dbsync.ts";
import { hashPassword, randomToken } from "../src/server/util.ts";
import { computeTotals } from "../src/server/pricing.ts";
import { SETTING_DEFAULTS } from "../src/server/settings.ts";
import fs from "node:fs";
import path from "node:path";

// Representative photos produced by scripts/images.mjs; only files that exist are referenced.
const ALT: Record<string, string> = {};
function seedImages(slug: string, name: string, cat: string) {
  const out: { src: string; alt: string }[] = [];
  for (let n = 1; n <= 4; n++) {
    const src = `/images/products/${slug}-${n}.webp`;
    if (fs.existsSync(path.join(process.cwd(), "public", src))) out.push({ src, alt: `${name}${ALT[cat] ? `: ${ALT[cat]}` : ""}, ${n === 1 ? "worn by a model" : "detail view"} (demo image)` });
  }
  return JSON.stringify(out);
}

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const iso = (d: Date) => d.toISOString();

// ---- Checkout demo catalogue (fictional; replace in Admin > Products) ----
const CATS: [string, string, "ethnic" | "western", string][] = [
  ["tees", "Oversized Tees", "western", "Heavyweight cotton, boxy cuts, dropped shoulders."],
  ["hoodies", "Hoodies", "western", "Brushed fleece hoodies built to live in."],
  ["cargo", "Cargo Pants", "western", "Utility pockets, relaxed legs, adjustable hems."],
  ["denim", "Denim", "western", "Vintage washes, baggy fits and trucker jackets."],
  ["jackets", "Jackets", "western", "Biker, varsity and field jackets with attitude."],
  ["shirts", "Shirts & Tops", "western", "Satin shirts, ribbed tops and statement blouses."],
  ["dresses", "Dresses", "western", "Shirt dresses, midis and minimal black dresses."],
  ["co-ords", "Co-ord Sets", "western", "Matching sets that do the styling for you."],
  ["party", "Party Wear", "western", "Satin, sequins and lace for after dark."],
];
const COLS: [string, string, string, string][] = [
  ["streetwear", "Streetwear", "Oversized tees, hoodies and cargos for the everyday.", "/images/collections/col-streetwear.webp"],
  ["essentials", "Essentials", "The pieces you will reach for every single day.", "/images/collections/col-essentials.webp"],
  ["new-season", "The New Season", "Fresh drops across Western and ethnic.", "/images/collections/col-new.webp"],
  ["denim-edit", "The Denim Edit", "Washed, baggy, layered.", "/images/collections/col-denim.webp"],
  ["party-edit", "After Dark", "Satin, sequins and leather for nights out.", "/images/collections/col-occasion.webp"],
];

type V = [string, string, number];
const W = ["XS", "S", "M", "L", "XL", "XXL"], U = ["S", "M", "L", "XL", "XXL"];
let sv = 7;
const st = () => { sv = (sv * 31 + 17) % 29; return sv < 3 ? 0 : sv < 6 ? sv - 2 : sv; };
const vars = (sizes: string[], colours: string[]): V[] => colours.flatMap((c) => sizes.map((s) => [s, c, st()] as V));
const gst = (price: number) => (price <= 2500 ? 5 : 18); // apparel GST slab (demo assumption; confirm with your CA)

interface D { n: string; c: string; p: number; cp?: number; v: V[]; occ: string; style: string; cols: string[]; f?: 1; cs?: 1; d: string; spec: [string, string][] }
const P: D[] = [
  // Streetwear
  { n: "Boxy Oversized Tee Bone", c: "tees", p: 1499, v: vars(U, ["Bone"]), occ: "Everyday,Casual Chic", style: "Streetwear", cols: ["streetwear", "essentials", "new-season"], f: 1, d: "240 GSM combed cotton in a boxy, dropped-shoulder cut. The tee everything else is built on.", spec: [["Fabric", "100% cotton, 240 GSM"], ["Fit", "Oversized, boxy"], ["Sleeves", "Half, dropped shoulder"]] },
  { n: "Heavyweight Oversized Tee Black", c: "tees", p: 1599, v: vars(U, ["Black"]), occ: "Everyday,Casual Chic", style: "Streetwear", cols: ["streetwear", "essentials"], f: 1, d: "A dense black tee with contrast flatlock seams and a structured neckband that holds its shape.", spec: [["Fabric", "100% cotton, 260 GSM"], ["Fit", "Oversized"], ["Detail", "Contrast flatlock stitching"]] },
  { n: "Washed Grey Oversized Tee", c: "tees", p: 1399, cp: 1699, v: vars(W, ["Washed Grey"]), occ: "Everyday", style: "Streetwear", cols: ["streetwear", "essentials"], d: "Garment-washed for a soft, lived-in feel and a faded charcoal tone.", spec: [["Fabric", "100% cotton, garment washed"], ["Fit", "Oversized"]] },
  { n: "Essential Hoodie Taupe", c: "hoodies", p: 2799, v: vars(U, ["Taupe"]), occ: "Everyday,Vacation", style: "Streetwear", cols: ["streetwear", "essentials"], f: 1, d: "Brushed-back fleece with a double-layer hood, kangaroo pocket and ribbed cuffs.", spec: [["Fabric", "Cotton fleece, 380 GSM"], ["Fit", "Relaxed"]] },
  { n: "Bark Brown Hoodie", c: "hoodies", p: 2999, v: vars(U, ["Bark"]), occ: "Everyday", style: "Streetwear", cols: ["streetwear", "new-season"], d: "A deep brown hoodie with flat drawcords and a heavyweight drape.", spec: [["Fabric", "Cotton fleece, 400 GSM"], ["Fit", "Oversized"]] },
  { n: "Olive Utility Cargo", c: "cargo", p: 2499, v: vars(W, ["Olive"]), occ: "Everyday,Casual Chic", style: "Streetwear", cols: ["streetwear", "new-season"], f: 1, d: "Wide-leg cargos with bellows pockets and toggle hems.", spec: [["Fabric", "Cotton twill"], ["Fit", "Wide leg"], ["Length", "Full, toggle hem"]] },
  { n: "Black Parachute Cargo", c: "cargo", p: 2299, v: vars(W, ["Black"]), occ: "Everyday,Party", style: "Streetwear", cols: ["streetwear"], d: "Lightweight parachute fabric with six pockets and a drawstring waist.", spec: [["Fabric", "Nylon blend"], ["Fit", "Relaxed, tapered"]] },
  { n: "Sand Cargo Trousers", c: "cargo", p: 2399, v: vars(W, ["Sand"]), occ: "Everyday,Vacation", style: "Streetwear", cols: ["streetwear", "essentials"], d: "Low-slung sand cargos with drawcord cuffs.", spec: [["Fabric", "Cotton ripstop"], ["Fit", "Baggy"]] },
  // Western
  { n: "Vintage Wash Denim Jacket", c: "denim", p: 3499, v: vars(U, ["Mid Wash"]), occ: "Everyday,Casual Chic", style: "Streetwear", cols: ["denim-edit", "new-season"], f: 1, d: "A classic trucker in a sun-faded vintage wash with chest flap pockets.", spec: [["Fabric", "Rigid cotton denim"], ["Fit", "Regular"]] },
  { n: "Light Wash Trucker Jacket", c: "denim", p: 3299, v: vars(U, ["Light Wash"]), occ: "Everyday", style: "Minimal", cols: ["denim-edit"], d: "Light-wash trucker jacket, cut slightly cropped to layer over hoodies.", spec: [["Fabric", "Cotton denim"], ["Fit", "Cropped"]] },
  { n: "Baggy Straight Jeans", c: "denim", p: 2799, v: vars(W, ["Light Blue"]), occ: "Everyday,Casual Chic", style: "Streetwear", cols: ["denim-edit", "streetwear"], f: 1, d: "High-rise, baggy straight jeans that pool over sneakers.", spec: [["Fabric", "Cotton denim"], ["Fit", "Baggy straight"], ["Length", "Full"]] },
  { n: "Relaxed Mom Jeans", c: "denim", p: 2499, v: vars(W, ["Mid Blue"]), occ: "Everyday", style: "Minimal", cols: ["denim-edit", "essentials"], d: "Relaxed mom jeans with a tapered ankle and raw hem.", spec: [["Fabric", "Cotton denim"], ["Fit", "Relaxed, tapered"]] },
  { n: "Shearling Collar Jacket", c: "jackets", p: 6999, v: vars(U, ["Smoke"]), occ: "Party,Casual Chic", style: "Statement", cols: ["new-season"], d: "A cropped faux-leather jacket with a plush faux-shearling collar.", spec: [["Fabric", "Faux leather, faux shearling collar"], ["Fit", "Boxy, cropped"]] },
  { n: "Oversized Biker Jacket", c: "jackets", p: 5999, v: vars(W, ["Black"]), occ: "Party,Casual Chic", style: "Statement", cols: ["party-edit", "new-season"], f: 1, d: "An oversized faux-leather biker with silver hardware.", spec: [["Fabric", "Faux leather"], ["Fit", "Oversized"]] },
  { n: "Red Satin Varsity Jacket", c: "jackets", p: 4499, v: vars(U, ["Red"]), occ: "Party,Casual Chic", style: "Streetwear", cols: ["streetwear"], d: "Glossy red satin with striped rib trims and snap buttons.", spec: [["Fabric", "Satin, quilted lining"], ["Fit", "Regular"]] },
  { n: "Olive Field Jacket", c: "jackets", p: 4999, v: vars(U, ["Olive"]), occ: "Everyday,Office Wear", style: "Minimal", cols: ["essentials"], d: "A padded field jacket with a corduroy collar.", spec: [["Fabric", "Cotton canvas"], ["Fit", "Regular"]] },
  { n: "Ivory Satin Shirt", c: "shirts", p: 2499, v: vars(W, ["Ivory"]), occ: "Office Wear,Party", style: "Minimal", cols: ["essentials"], d: "A fluid satin shirt to wear open, tucked or knotted.", spec: [["Fabric", "Satin"], ["Fit", "Relaxed"], ["Sleeves", "Long"]] },
  { n: "Satin Wrap Shirt", c: "shirts", p: 2699, v: vars(W, ["Ink"]), occ: "Party,Office Wear", style: "Minimal", cols: ["party-edit"], f: 1, d: "A cropped satin shirt with a twist front and keyhole neckline.", spec: [["Fabric", "Satin"], ["Fit", "Cropped"]] },
  { n: "Ribbed Mock-Neck Top", c: "shirts", p: 1299, v: vars(W, ["Black"]), occ: "Everyday,Party", style: "Minimal", cols: ["essentials", "new-season"], d: "A second-skin ribbed top with a mock neck and long sleeves.", spec: [["Fabric", "Cotton-modal rib"], ["Fit", "Slim"], ["Sleeves", "Long"]] },
  { n: "Ruffled Off-Shoulder Top", c: "shirts", p: 1999, v: vars(W, ["White"]), occ: "Party,Vacation", style: "Statement", cols: [], d: "Tiered ruffles on a smocked off-shoulder top.", spec: [["Fabric", "Cotton poplin"], ["Fit", "Cropped"]] },
  { n: "Sage Shirt Dress", c: "dresses", p: 3299, v: vars(W, ["Sage"]), occ: "Vacation,Office Wear", style: "Minimal", cols: ["essentials"], d: "A belted poplin shirt dress with rolled sleeves.", spec: [["Fabric", "Cotton poplin"], ["Length", "Midi"]] },
  { n: "Noir Bell-Sleeve Dress", c: "dresses", p: 3999, v: vars(W, ["Black"]), occ: "Party", style: "Statement", cols: ["party-edit"], f: 1, d: "Off-shoulder black dress with dramatic bell sleeves.", spec: [["Fabric", "Stretch crepe"], ["Fit", "Bodycon"], ["Length", "Knee"]] },
  { n: "Blush Ruffle Midi Dress", c: "dresses", p: 3499, v: vars(W, ["Blush Floral"]), occ: "Vacation", style: "Boho", cols: [], d: "Ruffled tiers and balloon sleeves in a blush floral.", spec: [["Fabric", "Georgette"], ["Length", "Midi"]] },
  // Co-ords
  { n: "Monochrome Leaf Co-ord", c: "co-ords", p: 3999, v: vars(W, ["Monochrome"]), occ: "Casual Chic,Office Wear", style: "Contemporary", cols: ["new-season"], f: 1, d: "Black-and-ivory leaf print shirt with slim pants.", spec: [["Fabric", "Rayon"], ["Pattern", "Leaf print"]] },
  { n: "Blush Blossom Co-ord", c: "co-ords", p: 3799, v: vars(W, ["Blush"]), occ: "Vacation,Casual Chic", style: "Contemporary", cols: [], d: "Tunic and wide pants with a large blossom print.", spec: [["Fabric", "Cotton"], ["Pattern", "Floral"]] },
  { n: "Ikat Garden Co-ord", c: "co-ords", p: 3499, v: vars(W, ["Coral Teal"]), occ: "Everyday,Vacation", style: "Boho", cols: [], d: "Coral and teal ikat-print shirt with matching pants.", spec: [["Fabric", "Cotton"], ["Pattern", "Ikat-inspired"]] },
  { n: "Ivory Linen Lounge Set", c: "co-ords", p: 4499, v: vars(W, ["Ivory"]), occ: "Vacation,Casual Chic", style: "Minimal", cols: ["essentials"], d: "Relaxed linen shirt and drawstring trousers.", spec: [["Fabric", "Linen blend"], ["Fit", "Relaxed"]] },
  // Occasion
  { n: "Scarlet Satin Gown", c: "party", p: 7999, v: vars(W, ["Scarlet"]), occ: "Party", style: "Statement", cols: ["party-edit"], f: 1, d: "A flowing scarlet satin gown with a thigh slit.", spec: [["Fabric", "Satin"], ["Length", "Floor"]] },
  { n: "Amethyst Lace Gown", c: "party", p: 9999, v: vars(W, ["Amethyst"]), occ: "Party,Wedding Guest", style: "Statement", cols: ["party-edit"], d: "Amethyst satin with a lace bodice.", spec: [["Fabric", "Satin with lace"], ["Length", "Floor"]] },
  { n: "Champagne Sequin Gown", c: "party", p: 10999, v: vars(W, ["Champagne"]), occ: "Party", style: "Statement", cols: ["party-edit"], d: "All-over champagne sequins with long sleeves.", spec: [["Fabric", "Sequinned mesh"], ["Sleeves", "Long"]] },
  // More streetwear & Western
  { n: "Classic White Crew Tee", c: "tees", p: 999, v: vars(U, ["White"]), occ: "Everyday", style: "Minimal", cols: ["essentials"], f: 1, d: "A clean, mid-weight crew tee that goes with everything.", spec: [["Fabric", "100% cotton, 200 GSM"], ["Fit", "Regular"]] },
  { n: "Stone Oversized Tee", c: "tees", p: 1299, v: vars(U, ["Stone"]), occ: "Everyday,Casual Chic", style: "Streetwear", cols: ["streetwear", "new-season"], d: "A stone-grey oversized tee with a tiny chest embroidery.", spec: [["Fabric", "100% cotton, 240 GSM"], ["Fit", "Oversized"]] },
  { n: "Cloud Grey Hoodie", c: "hoodies", p: 2599, v: vars(U, ["Cloud Grey"]), occ: "Everyday", style: "Minimal", cols: ["essentials"], d: "Soft light-grey hoodie with a roomy hood.", spec: [["Fabric", "Cotton fleece, 350 GSM"], ["Fit", "Relaxed"]] },
  { n: "Mocha Pullover Hoodie", c: "hoodies", p: 2799, v: vars(U, ["Mocha"]), occ: "Everyday,Vacation", style: "Streetwear", cols: ["streetwear"], d: "A warm mocha hoodie with a structured hood and ribbed hem.", spec: [["Fabric", "Cotton fleece, 380 GSM"], ["Fit", "Oversized"]] },
  { n: "Rust Wide-Leg Cargo", c: "cargo", p: 2499, v: vars(W, ["Rust"]), occ: "Everyday,Casual Chic", style: "Streetwear", cols: ["streetwear", "new-season"], f: 1, d: "Rust-orange wide cargos with oversized flap pockets.", spec: [["Fabric", "Cotton twill"], ["Fit", "Wide leg"]] },
  { n: "Black Jogger Cargo", c: "cargo", p: 1999, v: vars(W, ["Black"]), occ: "Everyday", style: "Streetwear", cols: ["essentials"], d: "Tapered jogger cargos with elastic cuffs.", spec: [["Fabric", "Cotton stretch"], ["Fit", "Tapered"]] },
  { n: "Denim Crop Jacket & Skirt Set", c: "co-ords", p: 4299, v: vars(W, ["Mid Wash"]), occ: "Casual Chic,Party", style: "Streetwear", cols: ["denim-edit"], d: "A cropped denim jacket with a matching panelled maxi skirt.", spec: [["Fabric", "Cotton denim"], ["Set includes", "Jacket and skirt"]] },
  { n: "Olive Flight Bomber", c: "jackets", p: 4799, v: vars(U, ["Olive"]), occ: "Everyday,Casual Chic", style: "Streetwear", cols: ["streetwear", "new-season"], f: 1, d: "A padded olive bomber with a utility sleeve pocket.", spec: [["Fabric", "Nylon shell, padded"], ["Fit", "Boxy"]] },
];

const FIRST = ["Aanya", "Diya", "Isha", "Kavya", "Meera", "Riya", "Sanya", "Tara", "Ananya", "Neha", "Priya", "Pooja"];
const LAST = ["Sharma", "Iyer", "Nair", "Mehta", "Reddy", "Patel", "Bose", "Gupta", "Menon", "Kapoor", "Singh", "Das"];
const CITIES: [string, string, string][] = [
  ["Mumbai", "Maharashtra", "400050"], ["Bengaluru", "Karnataka", "560034"], ["Delhi", "Delhi", "110017"], ["Kochi", "Kerala", "682016"],
  ["Pune", "Maharashtra", "411004"], ["Hyderabad", "Telangana", "500033"], ["Kolkata", "West Bengal", "700019"], ["Jaipur", "Rajasthan", "302001"],
];

function main() {
  const d = db();
  d.exec("PRAGMA foreign_keys = OFF");
  for (const t of ["order_notes", "order_history", "order_items", "orders", "inventory_tx", "reviews", "product_collections", "variants", "products",
    "collections", "categories", "coupons", "enquiries", "audit_logs", "newsletter", "sessions", "users", "settings", "addresses", "password_resets", "testimonials", "gallery"]) d.exec(`DELETE FROM ${t}`);
  d.exec("PRAGMA foreign_keys = ON");

  const adminEmail = process.env.ADMIN_EMAIL || "owner@example.com";
  const adminPw = process.env.ADMIN_PASSWORD || randomToken(9);
  const staffPw = randomToken(9);
  const demoPw = randomToken(9);
  const created: { role: string; email: string; password: string }[] = [];

  tx(() => {
    for (const [k, v] of Object.entries(SETTING_DEFAULTS)) run("INSERT INTO settings(key,value) VALUES(?,?)", k, v);
    CATS.forEach(([slug, name, dept, intro], i) => run("INSERT INTO categories(slug,name,sort,department,intro) VALUES(?,?,?,?,?)", slug, name, i, dept, intro));
    COLS.forEach(([slug, name, blurb, image], i) => run("INSERT INTO collections(slug,name,blurb,image,sort) VALUES(?,?,?,?,?)", slug, name, blurb, image, i));
    // Instagram-style gallery (demo imagery; replace in Admin > Content)
    for (let g = 1; g <= 12; g++) run("INSERT INTO gallery(src,alt,link,sort,created_at) VALUES(?,?,?,?,?)", `/images/gallery/s${g}.webp`, "Street style look (demo image)", "", g, new Date().toISOString());

    const now = new Date();
    const variantIds: { id: number; pid: number; price: number; gst: number; name: string; label: string; sku: string }[] = [];
    P.forEach((x, idx) => {
      const { n: name, c: cat, p: price, cp, v: vs, occ, style, cols, d: desc, spec } = x;
      const cat0 = CATS.find((c) => c[0] === cat)!;
      const catId = one<{ id: number }>("SELECT id FROM categories WHERE slug=?", cat)!.id;
      const created = new Date(now.getTime() - (((idx * 23) % P.length) + 1) * 1.3 * 86400_000); // interleave ethnic and western arrivals
      const g = gst(price);
      const care = /velvet|silk|zari|zardozi|sequin|satin|tissue|organza|brocade|lace|tulle/i.test(JSON.stringify(spec) + desc) ? "Dry clean only" : "Gentle hand wash in cold water, dry in shade";
      const specs = JSON.stringify([...spec, ["Care", care], ["Made in", "India"], ["Note", "Demo product for illustration"]]);
      const p = run(
        `INSERT INTO products(slug,name,description,specs,category_id,price,compare_price,gst_rate,featured,published,art_hue,art_kind,images,created_at,department,occasions,style,custom_stitching,is_demo)
         VALUES(?,?,?,?,?,?,?,?,?,1,?,?,?,?,?,?,?,?,1)`, slugify(name), name, desc, specs, catId, price, cp ?? null, g, x.f ? 1 : 0, 30, "frame",
        seedImages(slugify(name), name, cat), iso(created), cat0[2], occ, style, x.cs ? 1 : 0);
      for (const c of cols) run("INSERT INTO product_collections(product_id,collection_id) VALUES(?, (SELECT id FROM collections WHERE slug=?))", p.id, c);
      vs.forEach(([label, colour, stock], vi) => {
        const sku = `ADA-${String(p.id).padStart(3, "0")}-${vi + 1}`;
        const v = run("INSERT INTO variants(sku,product_id,label,colour,stock,low_stock) VALUES(?,?,?,?,?,3)", sku, p.id, label, colour, stock);
        run("INSERT INTO inventory_tx(variant_id,delta,reason,ref,actor,at) VALUES(?,?,?,?,?,?)", v.id, stock, "opening_stock", null, "seed", iso(created));
        variantIds.push({ id: v.id, pid: p.id, price, gst: g, name, label, sku });
      });
    });

    // users
    const adm = run("INSERT INTO users(email,name,phone,password_hash,role,created_at) VALUES(?,?,?,?,?,?)", adminEmail, "Store Owner", null, hashPassword(adminPw), "admin", iso(now));
    run("INSERT INTO users(email,name,phone,password_hash,role,created_at) VALUES(?,?,?,?,?,?)", "staff@example.com", "Packing Staff", null, hashPassword(staffPw), "staff", iso(now));
    created.push({ role: "admin", email: adminEmail, password: adminPw }, { role: "staff", email: "staff@example.com", password: staffPw });
    void adm;
    const custs: { id: number; name: string; email: string; phone: string; city: [string, string, string] }[] = [];
    for (let i = 0; i < 12; i++) {
      const name = `${FIRST[i]} ${LAST[i]}`;
      const email = `${FIRST[i].toLowerCase()}.${LAST[i].toLowerCase()}@example.com`;
      const phone = `9${String(800000000 + Math.floor(rand() * 99999999)).slice(0, 9)}`;
      const reg = new Date(now.getTime() - (100 - i * 6) * 86400_000);
      const u = run("INSERT INTO users(email,name,phone,password_hash,role,created_at) VALUES(?,?,?,?,?,?)", email, name, phone, hashPassword(i === 0 ? demoPw : randomToken(12)), "customer", iso(reg));
      custs.push({ id: u.id, name, email, phone, city: CITIES[i % CITIES.length] });
      if (i === 0) created.push({ role: "customer (demo)", email, password: demoPw });
    }

    // coupons
    const future = iso(new Date(now.getTime() + 60 * 86400_000));
    const past = iso(new Date(now.getTime() - 10 * 86400_000));
    const cp = (code: string, type: string, value: number, min: number, max: number | null, exp: string | null, limit: number | null, used: number, active: number) =>
      run("INSERT INTO coupons(code,type,value,min_order,max_discount,expires_at,usage_limit,used,active) VALUES(?,?,?,?,?,?,?,?,?)", code, type, value, min, max, exp, limit, used, active);
    cp("WELCOME10", "percent", 10, 500, 300, future, null, 3, 1);
    cp("FLAT500", "fixed", 500, 5000, null, future, 100, 0, 1);
    cp("FESTIVE15", "percent", 15, 8000, 3000, future, 50, 2, 1);
    cp("OLDSALE", "percent", 15, 0, null, past, null, 8, 1);
    cp("USEDUP", "fixed", 100, 0, null, future, 5, 5, 1);
    cp("PAUSED", "percent", 25, 0, null, future, null, 0, 0);

    // orders: 30 over the last 90 days
    const flow = ["pending", "confirmed", "processing", "packed", "shipped", "delivered"];
    const s = SETTING_DEFAULTS;
    for (let i = 0; i < 30; i++) {
      const age = Math.floor(90 - i * 3 + rand() * 2); // older first
      const created = new Date(now.getTime() - Math.max(0.2, age) * 86400_000);
      const cust = custs[i % custs.length];
      const items = new Map<number, number>();
      const n = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) { const v = pick(variantIds); items.set(v.id, 1 + Math.floor(rand() * 2)); }
      const lines = [...items].map(([vid, qty]) => ({ v: variantIds.find((x) => x.id === vid)!, qty }));
      const method: "online" | "cod" = rand() < 0.65 ? "online" : "cod";
      const t = computeTotals(lines.map((l) => ({ unitPrice: l.v.price, qty: l.qty, gstRate: l.v.gst })), 0,
        { freeAbove: Number(s.free_shipping_above), flat: Number(s.flat_shipping), codFee: Number(s.cod_fee) }, method);
      let finalStatus: string;
      const r = rand();
      if (age > 20) finalStatus = r < 0.8 ? "delivered" : r < 0.9 ? "cancelled" : "returned";
      else if (age > 8) finalStatus = r < 0.5 ? "shipped" : r < 0.8 ? "delivered" : "packed";
      else finalStatus = pick(["pending", "confirmed", "processing", "packed"]);
      const paid = method === "online" && finalStatus !== "pending" && finalStatus !== "cancelled";
      const payment = method === "cod" ? (finalStatus === "delivered" ? "cod_collected" : finalStatus === "cancelled" ? "void" : "cod_pending")
        : paid ? "paid" : finalStatus === "cancelled" ? "failed" : "pending";
      const number = `ADA-${now.getFullYear()}-${String(i + 1).padStart(6, "0")}`;
      const addr = { line1: `${10 + i}, Demo Residency, MG Road`, line2: "", city: cust.city[0], state: cust.city[1], pin: cust.city[2] };
      const o = run(
        `INSERT INTO orders(number,user_id,email,name,phone,address,subtotal,discount,shipping,cod_fee,tax,total,payment_method,payment_status,status,
           idem_key,access_token,stock_restored,tracking_courier,tracking_awb,created_at,updated_at,is_demo) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`,
        number, cust.id, cust.email, cust.name, cust.phone, JSON.stringify(addr), t.subtotal, 0, t.shipping, t.codFee, t.tax, t.total,
        method, payment, finalStatus, `seed-${i}-${randomToken(6)}`, randomToken(18),
        finalStatus === "cancelled" || finalStatus === "returned" ? 1 : 0,
        ["shipped", "delivered", "returned"].includes(finalStatus) ? "Delhivery (demo)" : null,
        ["shipped", "delivered", "returned"].includes(finalStatus) ? `DL${100000000 + i * 7919}` : null,
        iso(created), iso(created));
      for (const l of lines) run("INSERT INTO order_items(order_id,variant_id,product_id,name,variant_label,sku,qty,unit_price,gst_rate) VALUES(?,?,?,?,?,?,?,?,?)",
        o.id, l.v.id, l.v.pid, l.v.name, l.v.label, l.v.sku, l.qty, l.v.price, l.v.gst);
      // history
      const path = finalStatus === "cancelled" ? ["pending", "cancelled"] : finalStatus === "returned" ? [...flow, "returned"] : flow.slice(0, flow.indexOf(finalStatus) + 1);
      let prev: string | null = null;
      path.forEach((st, k) => {
        const at = new Date(created.getTime() + k * 14 * 3600_000);
        run("INSERT INTO order_history(order_id,from_status,to_status,actor,note,at) VALUES(?,?,?,?,?,?)", o.id, prev, st, k === 0 ? "customer" : "owner@example.com", null, iso(at));
        prev = st;
      });
    }

    // No reviews or testimonials are seeded: only genuine, approved customer feedback should be added (Admin > Content).
    run("INSERT INTO enquiries(kind,name,phone,email,message,status,created_at) VALUES(?,?,?,?,?,?,?)", "custom", "Demo Customer", "9876543210", "demo@example.com", "Can the Oversized Biker Jacket come in size XXL? (Demo enquiry)", "new", iso(now));
    run("UPDATE settings SET value=? WHERE key='order_seq'", "30");
  });

  console.log("\nSeed complete.\n");
  console.log("Accounts created (shown once, store them safely):");
  for (const c of created) console.log(`  ${c.role.padEnd(16)} ${c.email}  /  ${c.password}`);
  console.log(`\nProducts: ${one<{ n: number }>("SELECT COUNT(*) n FROM products")!.n}, orders: ${one<{ n: number }>("SELECT COUNT(*) n FROM orders")!.n}\n`);
}

main();
