# API_DOCUMENTATION.md — REST contract v1

> Owner: **Main Agent**. Status: **DRAFT — awaiting approval.**
> This is the contract. Subagents implement or consume it exactly; they never invent endpoints or fields. Change requests go to the Main Agent.

---

## 1. Conventions

- Base URL: `{API_URL}/api/v1` · JSON only (except uploads) · UTF-8.
- Auth: `Authorization: Bearer <accessToken>`.
- Money: integer cents (`totalCents: 1250` = $12.50). Currency is always USD.
- Ids: `id` strings. Dates: ISO 8601 UTC.
- Pagination: `?page=1&limit=20` (limit ≤ 50) → `meta: { page, limit, total, totalPages }`.

### Envelope
```json
// success
{ "success": true, "data": { ... }, "meta": { ... } }
// error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Phone is invalid", "details": [{ "path": "phone", "message": "Invalid phone" }] } }
```

### Error codes
| HTTP | code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | zod validation failed |
| 401 | `UNAUTHENTICATED` | missing/invalid token |
| 401 | `TOKEN_EXPIRED` | access token expired → client refreshes |
| 401 | `INVALID_CREDENTIALS` | login failed |
| 403 | `FORBIDDEN` | wrong role / wrong portal |
| 404 | `NOT_FOUND` | missing or not owned (incl. other restaurant's data) |
| 409 | `CONFLICT` | duplicate phone/email, duplicate transaction ref |
| 409 | `INVALID_STATUS_TRANSITION` | order/payment state change not allowed |
| 422 | `RESTAURANT_CLOSED` | ordering from closed restaurant |
| 422 | `ITEM_UNAVAILABLE` | `details` lists item ids |
| 422 | `FULFILLMENT_NOT_AVAILABLE` / `PAYMENT_METHOD_NOT_AVAILABLE` / `MIN_ORDER_NOT_MET` | |
| 422 | `PAYMENT_NOT_CONFIRMED` | completing order without confirmed payment |
| 429 | `RATE_LIMITED` | |
| 500 | `INTERNAL_ERROR` | |
| 503 | `SERVICE_UNAVAILABLE` | database not reachable; safe to try again |

### Shared response shapes
```ts
User        { id, name, phone, email?, role, restaurant?: string, addresses?: Address[], createdAt }
Address     { id, label, city, district, street?, landmark, notes?, isDefault }
RestaurantSummary { id, name, slug, coverImageUrl, logoUrl, cuisines[], rating:{average,count},
                    avgPrepMinutes, pickupEnabled, deliveryEnabled, deliveryFeeCents,
                    isOpenNow, isFeatured, address:{district, city} }
Restaurant  RestaurantSummary & { description, phone, email?, address, openingHours[], minOrderCents,
                    deliveryAreaNote?, paymentMethods:{ zaad:{enabled, merchantNumber?}, edahab:{...}, cash:{enabled} },
                    menuCategories:[{id,name,sortOrder}], isAcceptingOrders }
MenuItem    { id, restaurant, restaurantName?, categoryId, name, description, priceCents,
              compareAtPriceCents?, imageUrl, isAvailable }
Order       { id, orderNumber, restaurant:{id,name,phone,logoUrl}, customer?:{id,name,phone} (admin views),
              items:[{menuItem,name,imageUrl,unitPriceCents,quantity,specialInstructions,lineTotalCents}],
              subtotalCents, deliveryFeeCents, totalCents, fulfillmentType, deliveryAddress?, contact,
              customerNote?, status, statusHistory:[{status,at,byRole,note}], estimatedReadyAt?,
              rejectionReason?, cancellationReason?, paymentMethod, paymentStatus,
              payment:Payment, rating?, createdAt, completedAt? }
Payment     { id, orderId, orderNumber?, method, amountCents, currency, status, transactionRef?, payerPhone?,
              submittedAt?, reviewedAt?, rejectionReason?, merchantNumber? (zaad/edahab instructions),
              attempts?: [...] (admin only) }
```

---

## 2. Auth — owner: Main Agent

| Method | Path | Auth | Body | 200 data |
|---|---|---|---|---|
| POST | `/auth/register` | — | `{ name, phone, email?, password }` | `{ user, accessToken, refreshToken }` (201) |
| POST | `/auth/login` | — | `{ identifier, password }` (phone or email) — customers only | `{ user, accessToken, refreshToken }` |
| POST | `/auth/admin/login` | — | `{ identifier, password }` — admins only | `{ user, restaurant: RestaurantSummary, accessToken, refreshToken }` |
| POST | `/auth/refresh` | — | `{ refreshToken }` | `{ accessToken, refreshToken }` |
| POST | `/auth/logout` | Bearer | `{ refreshToken }` | `{}` |
| POST | `/auth/forgot-password` | — | `{ identifier }` | `{}` — always 200 |
| POST | `/auth/reset-password` | — | `{ identifier, code, newPassword }` | `{}` — revokes all refresh tokens |
| GET | `/auth/me` | Bearer | — | `{ user }` (+ `restaurant` for admins) |

Notes: a customer using `/auth/admin/login` (or the reverse) gets `401 INVALID_CREDENTIALS` (no role disclosure). Phone may be sent as `063…`, `63…` or `+25263…`; server normalizes.

## 3. Catalog (public, no auth) — owner: Subagent 2

| Method | Path | Query | 200 data |
|---|---|---|---|
| GET | `/meta/cuisines` | — | `[{ key, label }]` |
| GET | `/restaurants` | `search, cuisine, fulfillment (pickup\|delivery), openNow (bool), page, limit` | `RestaurantSummary[]` + meta |
| GET | `/restaurants/featured` | `limit` (≤10) | `RestaurantSummary[]` |
| GET | `/restaurants/:id` | — | `Restaurant` |
| GET | `/restaurants/:id/menu` | — | `{ categories: [{ id, name, items: MenuItem[] }] }` (unavailable items included with `isAvailable:false`; deleted excluded) |
| GET | `/menu-items/popular` | `limit` | `MenuItem[]` with `restaurantName` |
| GET | `/menu-items/offers` | `limit` | `MenuItem[]` with `restaurantName` |
| GET | `/menu-items/:id` | — | `MenuItem` + `restaurant: RestaurantSummary` |
| GET | `/search` | `q` (≥2 chars), `limit` | `{ restaurants: RestaurantSummary[], items: MenuItem[] }` |

Inactive restaurants and deleted items return 404.

## 4. Customer profile — owner: Subagent 2 · Auth: Bearer, role `customer`

| Method | Path | Body | 200 data |
|---|---|---|---|
| PATCH | `/me` | `{ name?, email?, phone? }` | `{ user }` (409 on duplicate) |
| PATCH | `/me/password` | `{ currentPassword, newPassword }` | `{ accessToken, refreshToken }`: new tokens for this device. Every other device is signed out at once |
| GET | `/me/addresses` | — | `Address[]` |
| POST | `/me/addresses` | `{ label, city?, district, street?, landmark, notes?, isDefault? }` | `Address` (201) |
| PATCH | `/me/addresses/:addressId` | partial Address | `Address` |
| DELETE | `/me/addresses/:addressId` | — | `{}` |

> `PATCH /me/password` reuses `auth.service.changePassword` (Main Agent) — S2 only wires route + controller.

## 5. Customer orders — owner: Main Agent · Auth: Bearer, role `customer`

| Method | Path | Body / Query | 200 data |
|---|---|---|---|
| POST | `/orders` | header `Idempotency-Key`; body below | `Order` (201; 200 if idempotent replay) |
| GET | `/orders` | `scope=active\|past`, `page, limit` | `Order[]` (summary: no statusHistory) + meta |
| GET | `/orders/:id` | — | `Order` |
| POST | `/orders/:id/cancel` | `{ reason? }` | `Order` — only when `pending` |
| POST | `/orders/:id/payment-reference` | `{ transactionRef, payerPhone }` | `Order` — payment → `submitted`; allowed when payment `pending`/`rejected`, method zaad/edahab, order not rejected/cancelled |
| POST | `/orders/:id/pay` | `{ payerPhone }` | `Order` — only when `payment.payInApp` is true (SifaloPay). Payment → `processing`; poll the order for `confirmed`, `rejected` or `submitted`. 409 while a payment is already running |
| POST | `/orders/:id/rating` | `{ rating: 1–5 }` | `Order` — only `completed`, once |

**POST /orders body**
```json
{
  "restaurantId": "665f...",
  "items": [{ "menuItemId": "6660...", "quantity": 2, "specialInstructions": "No onions" }],
  "fulfillmentType": "delivery",
  "deliveryAddress": { "label": "Home", "city": "Borama", "district": "Sheikh Osman", "landmark": "Near the main mosque", "notes": "Blue gate" },
  "contact": { "name": "Amina Yusuf", "phone": "+252634000001" },
  "paymentMethod": "zaad",
  "customerNote": "Call when outside"
}
```
Any client-sent price fields are ignored. Response includes `payment.merchantNumber` for zaad/edahab so the app can show "Send $X.XX to merchant number …".

## 5b. Notifications (any logged-in user)

| Method | Path | Body | 200 data |
|---|---|---|---|
| GET | `/notifications?limit=30` | — | `{ notifications: [{ id, type, title, body, orderId?, orderNumber?, paymentId?, read, createdAt }], unread }`. A customer sees their own; an admin sees their restaurant's |
| POST | `/notifications/read` | `{ ids?: string[] }` | `{ unread }`. Without ids, marks all read. Other people's ids are ignored |

See `docs/NOTIFICATIONS.md`.

## 6. Admin — all require Bearer + role `admin`; every route scoped to `req.user.restaurant`

### 6.1 Dashboard — owner: Subagent 2 (queries: Subagent 3)
| GET | `/admin/dashboard?days=7` | → `{ today: { totalOrders, revenueCents, pending, completed, cancelledOrRejected }, salesByDay: [{ date, orders, revenueCents }], recentOrders: Order[] (summary, 5) }` |
|---|---|---|

### 6.2 Orders — owner: Main Agent
| Method | Path | Body / Query | 200 data |
|---|---|---|---|
| GET | `/admin/orders` | `status` (one or comma list, or `active`), `search` (order number / customer phone), `page, limit` | `Order[]` + meta + `counts: { pending, accepted, preparing, ready, completed, cancelled }` |
| GET | `/admin/orders/:id` | — | `Order` with `customer` and full `payment` |
| POST | `/admin/orders/:id/accept` | `{ estimatedReadyMinutes? (5–180) }` | `Order` |
| POST | `/admin/orders/:id/reject` | `{ reason }` | `Order` |
| PATCH | `/admin/orders/:id/status` | `{ status, note?, reason?, confirmCashReceived? }` — `status` ∈ preparing, ready_for_pickup, out_for_delivery, completed, cancelled | `Order` |

### 6.3 Payments — owner: Main Agent
| Method | Path | Body / Query | 200 data |
|---|---|---|---|
| GET | `/admin/payments` | `status, method, from, to, page, limit` | `Payment[]` + meta |
| GET | `/admin/payments/:id` | — | `Payment` with `attempts` + order summary |
| POST | `/admin/payments/:id/confirm` | `{ note? }` | `Payment` — zaad/edahab: from `submitted`; cash: from `pending` when order is ready/out for delivery |
| POST | `/admin/payments/:id/reject` | `{ reason }` | `Payment` — from `submitted` |
| POST | `/admin/payments/:id/mark-refunded` | `{ note }` | `Payment` — from `confirmed`, only if order `rejected`/`cancelled` |

### 6.4 Menu — owner: Subagent 2
| Method | Path | Body / Query | 200 data |
|---|---|---|---|
| GET | `/admin/menu-items` | `categoryId, search, availability (available\|unavailable)` | `MenuItem[]` (not deleted) |
| GET | `/admin/menu-items/:id` | — | `MenuItem` |
| POST | `/admin/menu-items` | `{ name, description?, priceCents, compareAtPriceCents?, categoryId, imageUrl?, isAvailable? }` | `MenuItem` (201) |
| PATCH | `/admin/menu-items/:id` | partial | `MenuItem` |
| PATCH | `/admin/menu-items/:id/availability` | `{ isAvailable }` | `MenuItem` |
| DELETE | `/admin/menu-items/:id` | — | `{}` (soft delete) |
| GET | `/admin/menu-categories` | — | `[{ id, name, sortOrder, itemCount }]` |
| POST | `/admin/menu-categories` | `{ name, sortOrder? }` | `{ id, name, sortOrder, itemCount }` (201); 400 past 20 categories, 409 for a duplicate name |
| PATCH | `/admin/menu-categories/:categoryId` | `{ name?, sortOrder? }` | `{ id, name, sortOrder, itemCount }` |
| DELETE | `/admin/menu-categories/:categoryId` | — | `{}` — 409 `CONFLICT` if it still has items |

### 6.5 Uploads — owner: Subagent 2 (StorageService: Main Agent)
| POST | `/admin/uploads` | multipart `image` (jpeg/png/webp ≤ 3 MB) | `{ url }` (201) |
|---|---|---|---|

### 6.6 Restaurant settings — owner: Subagent 2
| Method | Path | Body | 200 data |
|---|---|---|---|
| GET | `/admin/restaurant` | — | `Restaurant` (incl. all settings) |
| PATCH | `/admin/restaurant` | `{ name?, description?, coverImageUrl?, logoUrl?, cuisines?, phone?, email?, address?, openingHours? }` | `Restaurant` |
| PATCH | `/admin/restaurant/availability` | `{ isAcceptingOrders }` | `Restaurant` |
| PATCH | `/admin/restaurant/fulfillment` | `{ pickupEnabled?, deliveryEnabled?, deliveryFeeCents?, minOrderCents?, deliveryAreaNote?, avgPrepMinutes? }` | `Restaurant` |
| PATCH | `/admin/restaurant/payment-methods` | `{ zaad?: { enabled, merchantNumber }, edahab?: {...}, cash?: { enabled } }` — at least one enabled | `Restaurant` |

### 6.7 Customers — owner: Subagent 2 (queries: Subagent 3)
| GET | `/admin/customers?search=&page=&limit=` | `[{ customer: {id,name,phone,email}, orderCount, totalSpentCents, lastOrderAt }]` + meta — only customers with ≥1 order at this restaurant |
|---|---|---|
| GET | `/admin/customers/:customerId` | `{ customer, stats: { orderCount, totalSpentCents, lastOrderAt }, orders: Order[] (this restaurant only) }` |

### 6.8 Admin profile — owner: Subagent 2
| GET | `/admin/profile` | `{ user, restaurant: RestaurantSummary }` |
|---|---|---|
| PATCH | `/admin/profile` | `{ name?, email?, phone? }` → `{ user }` |
| PATCH | `/admin/profile/password` | `{ currentPassword, newPassword }` → `{ accessToken, refreshToken }` for this device; every other device is signed out (uses `auth.service.changePassword`) |

## 7. Webhooks — owner: Main Agent (placeholder)
| POST | `/webhooks/payments/:provider` | Returns `501 NOT_IMPLEMENTED` until the owner configures a provider. Contract in `PAYMENT_INTEGRATION_GUIDE.md`. |
|---|---|---|

## 8. Health
| GET | `/health` | `{ status: "ok", db: "up" }` |
|---|---|---|

## 9. Change log
| Date | Change | By |
|---|---|---|
| 2026-12-06 | v1 draft | Main Agent |
| 2026-12-08 | Clarified while building MA-06/07. `GET /admin/orders` returns `data: { orders, counts }` plus `meta`. `ITEM_UNAVAILABLE` details are `[{ path, message, menuItemId }]`. `MIN_ORDER_NOT_MET` details carry `minOrderCents`. `GET /orders` without `scope` returns all orders. Admin payment responses add `reviewNote` and `order: { id, orderNumber, status, totalCents, fulfillmentType, customer }`. The `Idempotency-Key` header must be 8–64 letters, digits, `-` or `_`. `transactionRef` is uppercased and must be 4–40 letters, digits or `-`. Replaying a key returns 200 with the first order. A status change that loses a race returns 409 `INVALID_STATUS_TRANSITION`. | Main Agent |
| 2026-12-08 | Catalog and profile choices (Subagent 2, accepted). `openNow`: `true`/`1` filters, `false`/`0`/absent does not, anything else is 400. Popular and offers: default 10, max 50, available items of active restaurants only, sorted by `orderCount`. Featured: default and max 10. Search: default 10, max 50 per list, `q` up to 100 characters, case-insensitive match on name or description, unavailable items included with `isAvailable:false`. Menu: empty categories come back with `items: []`. `GET /menu-items/:id` returns `restaurant` as a RestaurantSummary. `PATCH /me`: `email: ''` or `null` removes it; an empty body returns 200. An 11th address returns 400 `VALIDATION_ERROR` (`path: 'addresses'`). Unsetting the default address moves the default to another address. Malformed ids return 404. Restaurant gains `isAcceptingOrders` (for a "not taking orders" banner). | Main Agent |
| 2026-12-08 | Admin choices (Subagent 2, accepted). Dashboard `today` and `salesByDay` group by `createdAt`; revenue counts completed orders with a confirmed payment. Category responses carry `itemCount`; more than 20 categories is 400. `GET /admin/customers/:customerId` lists the 50 newest orders, while `stats` covers all. `totalSpentCents` counts completed orders only. Renaming a restaurant keeps its `slug`. Empty strings clear optional settings fields. Replaced or deleted item images stay on disk, because past orders still show them. Customer search also matches local phone format (`063…`). | Main Agent |
