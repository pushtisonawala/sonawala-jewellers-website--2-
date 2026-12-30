# Implementation Plan and Decisions

## Screens and routes

| Stitch screen | Route |
| --- | --- |
| Home, desktop and mobile | `/` |
| Collection | `/collections` (filters and search live in the address) |
| Product detail | `/products/[slug]` |
| Bag and checkout | `/bag` |
| AI stylist | `/stylist`, plus the card on `/` |
| AI virtual try-on | `/try-on` |
| Admin dashboard | `/admin` |

Pages the designs link to or imply, built from the same parts: `/showroom`, `/wishlist`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/account`, `/order/[number]`, `/track`, `/info/[slug]`, and the other admin sections.

## Where the build differs from the designs, and why

- **1998 is now 1738** everywhere, including the hero, headers, promises and stylist bar.
- **Added to the header:** an account button. The designs had no way to sign in.
- **Added to the bag:** quantity controls, contact details and a delivery address. An order cannot be placed without them.
- **Phone screens:** the filter button, promo code and "view all" link were added so phones can do what desktops can.
- **"From" prices** on the category tiles are read from the catalogue, so they differ from the sample figures.
- **"Ear Fit: 98% Match"** became "Ear Alignment", the measured angle of the face. The original number could not be backed by anything real.
- **"Showroom Slot Confirmed"** became "requested". Staff confirm it, as the admin design shows.
- **The admin menu** has more entries than the design, for the sections you asked for.
- **The Ganga Aarti Mangalsutra** in the admin design has no photo, so it is seeded as a draft.

## Key decisions

- **Prices are never stored.** Price = weight × today's rate + making charge, in one function (`src/lib/pricing.ts`). This reproduces every price in the designs. Fixed prices are also supported.
- **Rates keep history.** Each change adds a row. Orders point at the row they used. A change above 10% in one step is refused, which catches typing mistakes and bad feeds.
- **Rate lock.** Opening the bag holds the rate for 30 minutes, which is what the "Live Gold Rate Locked" bar promises.
- **Stock is held at checkout** by a conditional database update, so two people cannot buy the last piece. Unpaid holds end after 30 minutes. If payment arrives later, the stock is taken again if it can be; otherwise the order goes on hold for staff.
- **No duplicate orders or payments.** Each attempt carries a unique key; settlement locks the order; each webhook event is processed once.
- **The browser never sets a price.** It sends the total it displayed, and checkout stops if that no longer matches the server.
- **The AI is grounded.** The model can only recommend pieces its tools returned. A reply containing a rupee figure that cannot be traced to the catalogue, today's rates or the customer's message is replaced. Brand answers use only approved content blocks. If the provider fails or the daily budget is spent, catalogue rules answer instead.
- **Try-on is private.** MediaPipe Face Mesh runs in the browser from this site's own files. Photos are never uploaded. It places earrings and necklaces; kadas are positioned by hand because it does not track wrists.
- **Sessions** are random tokens in an HTTP-only cookie, stored hashed. Passwords use scrypt. Permissions are checked in every admin route and page.

## Data model

Roles, users, sessions, addresses · categories, collections, products, images, variants, gemstones, attributes, stock movements, bullion rates · carts, wishlists, coupons, redemptions · orders, items, events, payments, refunds, webhook events, shipments, delivery zones · reviews, appointments, enquiries, notifications · AI conversations and messages · content, settings, audit log, rate limits. See `prisma/schema.prisma`.
