# Shri Sonawala Jewellers

The online store for Shri Sonawala Jewellers, Bhaironath, Varanasi. Founded 1738.

Next.js 16, React 19, TypeScript, Tailwind CSS, PostgreSQL and Prisma. The pages follow the Stitch screens in `stitch_sonawala_jewellers_e_commerce_store/`.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer. In this folder:

```bash
npm install
npm run local
```

Open http://localhost:3000. The first run creates `.env`, starts a private Postgres in `.local-db`, builds the tables, adds the catalogue and prints an administrator email and password once. Sign in with those, then open http://localhost:3000/admin.

If you already have Postgres (or use `docker compose up -d`), set `DATABASE_URL` in `.env`, then run `npm run db:deploy`, `npm run db:seed` and `npm run dev`.

## What works without any keys, and what does not

| Area | Without keys (development) | With keys |
| --- | --- | --- |
| Payments | A window marked "Development only" simulates success or a decline. No money moves. | Razorpay Checkout |
| AI stylist | Catalogue-matching rules, labelled "Catalogue Match" | Claude, with live catalogue lookups |
| Bullion rates | Update about hourly from gold-api.com, which needs no key | — |
| Email | Recorded in Admin → Activity Log as "Recorded, not sent" | Sent by SMTP |
| Couriers | Staff type the courier and AWB | Shiprocket books and tracks |
| Photos | Kept in `./storage` | S3-compatible bucket |
| Try-on | Works fully; it runs in the visitor's browser | — |

With `APP_ENV=production`, simulated payments cannot run. If Razorpay keys are missing, checkout says online payment is unavailable.

**Not yet tested against live accounts:** Razorpay, Anthropic, Shiprocket, SMTP and S3. Their request handling is written, and Razorpay's signing, capture, refund and webhook logic is covered by tests with a stand-in gateway. Run one real test-mode order through each before launch.

Every setting is explained in `.env.example`.

## Before you launch

1. **Remove the sample figures.** The star ratings (4.9 (128) and so on) come from the design, not from customers. A production seed (`APP_ENV=production npm run db:seed`) leaves them out. To clear them from a database that already has them:
   `UPDATE "Product" SET "ratingAvg" = NULL, "ratingCount" = 0, "ratingIsDemo" = false WHERE "ratingIsDemo";`
2. **Check product facts and prices.** Names, weights and prices are from the design. Confirm each piece's weight, making charge, purity, certification and struck-through price. A struck-through price should be one the piece really sold at.
3. **Check the gold and silver rates** in Admin → Overview. They follow the world price plus a margin for duty and local premium. Type your own counter rate once and later updates follow it. Do this again whenever import duty changes.
4. **Read the policy and heritage pages** in Admin → Content. The exchange, delivery and care wording was drafted from short lines in the design. The AI stylist repeats it.
5. **Add your privacy policy, terms and refund policy.** Razorpay asks for these when it activates an account. They are not included, because they need your legal review.
6. **Confirm GST treatment** with your accountant. Prices are treated as including 3% GST.

## Deploy

### Render

`render.yaml` sets up the site and a Postgres database on Render's free plans.

Free limits: the site sleeps after 15 quiet minutes, so the next visit is slow. Render deletes a free database 30 days after it is created, plus a short grace period, unless you upgrade it. To avoid that without paying, create a free Postgres elsewhere (Neon, for example) and set `DATABASE_URL` to it. Free services also block the usual email ports, so use an SMTP provider that offers port 2525 or 2587. Uploaded photos are kept in the database.

1. Put this folder in a private GitHub repository. `.env` and the Stitch folder are left out by `.gitignore`.
2. In Render: New → Blueprint, choose the repository, and enter `ADMIN_EMAIL` and an `ADMIN_PASSWORD` of 12 characters or more.
3. Each push to GitHub publishes the new version. Add provider keys under the service's Environment page.
4. When you add your own domain, set `APP_URL` to it.

Steps 1 to 5 and 7 below are already covered by the Blueprint.

### Anywhere else

Any Node host works: a VPS, Railway, Render, Fly, or Vercel.

1. Create a PostgreSQL 14+ database and set `DATABASE_URL`.
2. Set `APP_ENV=production`, `APP_URL`, `CRON_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and your provider keys.
3. Set `TRUSTED_PROXY_HOPS=1` when one proxy or load balancer sits in front (Vercel, nginx). Rate limits need this to tell visitors apart.
4. Build and start:

   ```bash
   npm ci
   npm run build
   npm run release
   npm start
   ```

   `npm run release` applies migrations and fills an empty database once. The included `Dockerfile` does all of this.
5. Without S3, keep `./storage` on a persistent disk. Vercel has none, so S3 is required there.
6. In Razorpay, add the webhook `{APP_URL}/api/webhooks/razorpay` with the events `payment.captured`, `payment.failed`, `refund.processed` and `refund.failed`.
7. Schedule these requests with the header `Authorization: Bearer $CRON_SECRET`:

   | Path | How often | Does |
   | --- | --- | --- |
   | `/api/cron/frequent` | 5 minutes | Releases unpaid stock, retries emails |
   | `/api/cron/hourly` | 30–60 minutes | Syncs rates and courier status |
   | `/api/cron/daily` | Daily | Deletes old AI chats, sessions and guest bags |

## Everyday tasks

- **Give someone staff access:** they create a normal account, then an administrator changes their role in Admin → Customers & Team. Roles are Showroom Staff, Store Manager and Administrator.
- **Create another administrator:** `npm run admin:create -- name@example.com`
- **Add try-on for a piece:** put a cut-out image in `public/tryon/`, then set `tryOnAsset` and `tryOnAnchor` (`EARS`, `NECK` or `WRIST`) on the product with `npx prisma studio`.
- **Use a different AI provider:** implement `StylistModel` in `src/server/services/ai/types.ts` and return it from `getModel` in `index.ts`.

## Tests

```bash
npm test                       # business logic, on a separate *_test database
npx playwright install chromium
npm run build && npm run test:e2e   # the full journey in a browser
```

Both need the database running, so keep `npm run local` open in another window. The browser tests use your development database; do not point them at production.

## Where things are

```
prisma/               schema, migrations, seed
src/app/              pages and API routes
src/components/       shared interface; admin/ holds the admin parts
src/lib/              pricing, search parsing, validation, brand facts (used by both sides)
src/server/           database, sign-in, rate limits
src/server/services/  business logic; payments, shipping and ai each have their own folder
tests/                integration and browser tests
docs/                 PLAN.md (design decisions) and API.md
```
