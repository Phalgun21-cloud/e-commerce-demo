# CHECKOUT: premium ethnic and Western fashion store (demo build)

A complete, working e-commerce website concept for **Checkout Clothing Store**, combining Indian ethnic wear and contemporary Western wear: storefront, cart, checkout with Razorpay test mode, customer accounts and an admin dashboard.

> **Demo content.** All 64 products, prices, descriptions, imagery and the 30 sample orders are fictional demonstration data and are marked as such (“Demo product”, “Demo order”). They are not actual Checkout Clothing Store inventory. Replace them in Admin before launch. No reviews or testimonials are seeded; only genuine, customer-approved feedback should be added.

## What is included

**Storefront**
- Home: announcement bar, sticky navigation with Ethnic and Western mega menus, editorial hero, category discovery (7 ethnic + 7 Western categories), new arrivals, “Tradition, Reimagined.” and “Modern Looks. Effortless Confidence.” showcases, campaign, bestsellers, 8 occasion tiles, curated collections, brand story, Instagram gallery, testimonials (shown only when added), “Stay in Style.” newsletter, full footer.
- Collections: `/collections` (landing), `/collections/ethnic-wear`, `/western-wear`, `/new-arrivals`, `/bestsellers`, `/occasion-wear`, `/collections/all`, every category (e.g. `/collections/sarees`), every curated collection (e.g. `/collections/festive-edit`) and every occasion (e.g. `/collections/occasion-party`).
- Working filters: category, price range, size, colour, occasion, style, availability, custom stitching. Sorting: featured, newest, price low to high, price high to low, bestselling. Load more, active-filter chips, grid/list view, mobile filter drawer. All filters are in the URL.
- Search with live suggestions (products and categories), recent searches on the device, popular terms and a results page at `/search?q=`.
- Product page: gallery with zoom and lightbox, price with discount only where set, colours, sizes, size guide, quantity, stock, Add to Bag, Buy Now, wishlist, PIN-code delivery check, delivery estimates, specifications (only fields entered for that product), fabric and care, shipping and returns, related and recently viewed products. Ethnic pieces can show blouse, dupatta and occasion details and a **Request custom stitching** button.
- Size guide (`/size-guide`): ethnic, dresses, tops, bottom wear; custom sizing request.
- Cart: add, remove, quantities, change size/colour per line, coupons, shipping, totals. Checkout: contact, shipping address, separate billing address, standard or express delivery, online payment or cash on delivery.
- Payments: Razorpay **test mode** when keys are set, otherwise a clearly labelled simulated gateway. Payment signatures are verified on the server, and orders are only marked paid after verification. Stock is reserved atomically; unpaid online orders release stock after 15 minutes.
- Accounts: sign up, sign in, forgot/reset password, profile, change password, saved addresses, order history with tracking, wishlist (move to bag), recently viewed.
- WhatsApp: floating button plus pre-filled messages for product questions, sizing, custom stitching, availability and order questions (click-to-chat; no automatic messages are sent).

**Admin (`/admin`)**: dashboard with sales, orders, revenue trends and bestsellers; products (variants, sizes, colours, stock, pricing, images, department, occasions, style, custom stitching, featured, published); collections (banner, order, product assignment); orders (status flow, cancellations, returns, refunds, notes, tracking, billing, delivery method, packing slip and invoice); fulfilment board; inventory with adjustment history and low-stock alerts; customers; coupons; newsletter subscribers with CSV export; content (announcement bar, hero, campaign, brand story, policies, FAQs, testimonials, Instagram gallery); store settings. Roles: `admin` (everything) and `staff` (orders, inventory, enquiries).

## Local setup
Requires Node.js 22.13 or newer.
```bash
npm install
cp .env.example .env.local        # then edit values
npm run seed                      # creates demo data and prints admin / staff / demo-customer logins once
npm run dev                       # http://localhost:3000
```
`npm run seed` **resets all data**. Set `ADMIN_EMAIL` / `ADMIN_PASSWORD` before seeding to choose the owner login.

Production: `npm run build && npm start`.

## Environment variables
See `.env.example`. Secrets (Razorpay secret, webhook secret) are only read on the server and never sent to the browser.

## Database
This build uses **SQLite** (built into Node), so it runs anywhere with no setup. The brief asks for **MongoDB Atlas**; that has not been connected because no Atlas cluster or credentials were available. All data access is isolated in `src/server/*`, so moving to MongoDB means re-implementing those modules (users, products, variants, categories, collections, orders, addresses, coupons, reviews, inventory transactions, newsletter, settings) against the official MongoDB driver and pointing `MONGODB_URI` at your cluster. Note that SQLite needs a persistent disk: host on a VPS, Render or Railway with a volume, not on serverless functions.

## Images
`public/images` holds demo photographs from Unsplash under the Unsplash Licence (credits in `public/images/CREDITS.md`). They are not Checkout Clothing Store products or models. To replace a product photo, upload it in Admin > Products. To rebuild the bundled demo images: `npm run images`.

Uploads are validated by file content, re-encoded to WebP (metadata stripped) and saved under `data/uploads`. A Cloudinary/S3 adapter is stubbed in `src/server/storage.ts` for production.

## Razorpay test mode
1. Create test keys in the Razorpay dashboard and set `RAZORPAY_KEY_ID` (starts with `rzp_test_`) and `RAZORPAY_KEY_SECRET`.
2. Add a webhook to `https://your-site/api/webhooks/razorpay` for `payment.captured`, `payment.failed` and `order.paid`, and set `RAZORPAY_WEBHOOK_SECRET`.
3. The simulated gateway turns off automatically when keys are present. The live Razorpay path has not been exercised against Razorpay's servers from this environment.

## Not connected yet (by design, needs the business's accounts)
- **Email**: order confirmations and password-reset emails are not sent. Reset links are written to the server log. Connect a provider (Resend, SES, SMTP) in `src/app/actions/account.ts`.
- **Shipping**: PIN checks and delivery estimates use built-in demo rules, not a courier API.
- **WhatsApp**: click-to-chat only. Automatic messages need the WhatsApp Business API.
- Wishlist and recently viewed are stored on the shopper's device (not synced across devices).
- Contact details, address, Instagram and WhatsApp number are placeholders until confirmed (Admin > Settings).
- Policies are demo text and need legal review.

## Tests
```bash
npm run typecheck
npm test                       # unit: pricing (incl. express delivery), stock, idempotency, coupons, payments, transitions, images
npm run build && npm start     # in another terminal, then (BASE defaults to http://localhost:3300):
BASE=http://localhost:3000 npm run test:e2e   # 48 HTTP checks incl. access control and uploads
BASE=http://localhost:3000 CHROME_PATH=... ADMIN_PASSWORD=... npm run test:ui     # browser journeys
BASE=http://localhost:3000 CHROME_PATH=... ADMIN_PASSWORD=... npm run test:a11y   # axe WCAG 2.1 AA scan
```
Checkout is rate-limited (15 attempts per 10 minutes per IP), so restart the server between repeated e2e runs.

## Deployment
1. Use a Node host with a persistent disk (VPS, Render, Railway, Fly.io with a volume).
2. Set the environment variables from `.env.example` (production values, `NEXT_PUBLIC_SITE_URL` = your domain).
3. `npm ci && npm run build`, then `npm run seed` once (or import real data), then `npm start` behind HTTPS.
4. Back up `data/adaa.db` and `data/uploads` regularly.

## Deploying to Vercel / serverless

Serverless hosts have a read-only filesystem. On Vercel (or Netlify / AWS Lambda) the app copies the bundled
demo snapshot `data/seed.db` into the temp directory on first request and uses that. Data written there
(orders, sign-ups, admin edits) is per-instance and resets on cold starts, which is fine for a demo.
For real orders, set `DATABASE_PATH` to a persistent disk (e.g. Render/Railway/Fly volume) or move to a hosted database.

Regenerate the snapshot after changing the catalogue:

```bash
rm -f data/seed.db && DATABASE_PATH=./data/seed.db ADMIN_PASSWORD='choose-one' npm run seed
```

Recommended env vars: `NEXT_PUBLIC_SITE_URL`, `MOCK_GATEWAY_SECRET`, and Razorpay **test** keys if you want the real test checkout.

## Recommended hosting for a working demo (orders persist)

Vercel runs many short-lived instances, each with its own temp copy of the database, so an order created on
one instance can be "not found" on the next request (e.g. after payment). For a demo where checkout, payment
and order pages work end to end, use a host with one server and a persistent disk:

**Railway** (or Render / Fly.io):
1. New project, then **Deploy from GitHub repo**, and pick this repo.
2. Add a **Volume** mounted at `/data`.
3. Variables: `DATABASE_PATH=/data/adaa.db`, `UPLOAD_DIR=/data/uploads`, `NEXT_PUBLIC_SITE_URL=https://<your-domain>`,
   `MOCK_GATEWAY_SECRET=<random string>` (and Razorpay **test** keys if you have them).
4. Build command `npm run build`, start command `npm start` (Next.js reads `PORT` automatically).

On first boot the app copies `data/seed.db` to the volume, so the demo catalogue and accounts are ready.

## Vercel + Turso (recommended for Vercel)

The data layer (`src/server/db.ts`) talks to **Turso** (hosted libSQL) when `TURSO_DATABASE_URL` is set, so every
Vercel instance shares one database and checkout, payment, order pages and admin edits work end to end.
Without it, the app uses a local SQLite file.

1. Create a database at https://turso.tech (free tier), then copy its **URL** (`libsql://…`) and create a **token**.
2. Load the demo data once from your machine:
   ```bash
   TURSO_DATABASE_URL=libsql://<db>.turso.io TURSO_AUTH_TOKEN=<token> npm run db:push
   ```
3. In Vercel, go to **Project Settings**, then **Environment Variables**, and add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `MOCK_GATEWAY_SECRET`
   (any random string), `NEXT_PUBLIC_SITE_URL`, then **Redeploy**.
