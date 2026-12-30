# API

JSON in and out. Money is in paise; weights are in milligrams.

```json
{ "ok": true, "data": {} }
{ "ok": false, "error": { "code": "OUT_OF_STOCK", "message": "Only 2 available.", "details": null } }
```

Sign-in uses the `ssj_session` cookie. Requests that change data are refused from other origins. Common statuses: 401 not signed in, 403 not allowed, 404 not found, 409 conflict, 422 invalid input (`details` lists fields), 429 too many requests. Request shapes are in `src/lib/schemas.ts`.

## Shop

| Method and path | Purpose |
| --- | --- |
| GET `/api/products` | List. `q`, `craft`, `category`, `collection`, `occasion`, `gemstone`, `price`, `sort` |
| GET `/api/products/{slug}` | Details and recommendations |
| POST `/api/products/{slug}/reviews` | Review a delivered purchase (signed in) |
| GET `/api/rates` | Current bullion rates |
| GET `/api/delivery/{pin}` | Delivery estimate |
| GET `/api/cart` | Bag with server-calculated totals |
| POST `/api/cart/items` | `{ variantId, quantity }` |
| PATCH, DELETE `/api/cart/items/{id}` | Change quantity, remove |
| POST, DELETE `/api/cart/coupon` | Apply `{ code }`, remove |
| POST, DELETE `/api/wishlist` | `{ productId }` (signed in) |

## Checkout and orders

| Method and path | Purpose |
| --- | --- |
| POST `/api/checkout` | Creates the order and payment session. Repeat with the same `idempotencyKey` to get the same order |
| POST `/api/checkout/verify` | `{ providerOrderId, providerPaymentId, signature }` |
| POST `/api/webhooks/razorpay` | Signed Razorpay events |
| POST `/api/orders/track` | `{ number, contact }`, returns the private order link |
| POST `/api/orders/{number}/cancel` | Owner, or `{ token }` |
| POST `/api/dev/mock-payment` | Development only; 404 otherwise |

## Account, showroom and AI

| Method and path | Purpose |
| --- | --- |
| POST `/api/auth/register`, `login`, `logout`, `forgot`, `reset` | Accounts |
| PATCH `/api/account/profile` · POST `/api/account/password` | Profile |
| GET, POST `/api/account/addresses` · PATCH, DELETE `/{id}` | Addresses |
| POST `/api/appointments` | Request a showroom visit |
| POST `/api/contact` | Enquiry |
| GET, POST, DELETE `/api/ai/chat` | Read, continue or erase the visitor's conversation |

## Admin

Each needs the permission shown.

| Method and path | Permission |
| --- | --- |
| PUT `/api/admin/rates` · POST `/api/admin/rates/sync` | `rates.manage` |
| POST `/api/admin/products` · PUT, PATCH, DELETE `/{id}` · POST, PUT, DELETE `/{id}/images` | `catalogue.manage` |
| POST `/api/admin/categories`, `/api/admin/collections` · PUT, DELETE `/{id}` | `catalogue.manage` |
| PATCH `/api/admin/orders/{id}` · POST `/{id}/dispatch`, `/{id}/refund` · POST `/api/admin/refunds/{id}` | `orders.manage` |
| PATCH `/api/admin/appointments/{id}`, `/api/admin/messages/{id}` | `appointments.manage` |
| POST `/api/admin/coupons` · PUT, DELETE `/{id}` · PUT `/api/admin/settings/commerce` | `promotions.manage` |
| PUT `/api/admin/content/{key}` · POST `/api/admin/content/image` · PATCH `/api/admin/reviews/{id}` | `content.manage` |
| PUT `/api/admin/settings/ai` | `ai.manage` |
| PATCH `/api/admin/users/{id}` | `team.manage` |

## Operations

GET `/api/health` checks the database. GET `/api/cron/{frequent|hourly|daily}` needs `Authorization: Bearer $CRON_SECRET`.
