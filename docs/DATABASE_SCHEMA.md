# DATABASE_SCHEMA.md

> Owner: **Main Agent** (design) · Implementation: **Subagent 3** (Mongoose models).
> Status: **DRAFT — awaiting approval.** Any field/index change requires Main Agent approval and an update to this file.

---

## 1. Conventions

- Mongoose, `timestamps: true` on every collection (`createdAt`, `updatedAt`).
- `toJSON` transform on every model: `_id` → `id` (string), remove `__v`, remove secrets (`passwordHash`, `tokenHash`, `codeHash`).
- Money: integer **cents**, field suffix `Cents`, `min: 0`, validated `Number.isInteger`.
- Enums imported from `server/src/constants` — never hardcoded strings in models.
- Phone stored normalized E.164: `+252XXXXXXXXX` (regex `^\+252\d{8,9}$`).
- Soft delete only where noted (`MenuItem.isDeleted`). Nothing is hard-deleted by application code except expired tokens/codes (TTL indexes).
- Collections: `users`, `restaurants`, `menuitems`, `orders`, `payments`, `refreshtokens`, `passwordresets`, `counters`.

## 2. Enums (`server/src/constants`, mirrored in `mobile/src/constants`)

| Name | Values |
|---|---|
| `ROLES` | `customer`, `admin` |
| `ORDER_STATUS` | `pending`, `accepted`, `preparing`, `ready_for_pickup`, `out_for_delivery`, `completed`, `rejected`, `cancelled` |
| `ACTIVE_ORDER_STATUSES` | `pending`, `accepted`, `preparing`, `ready_for_pickup`, `out_for_delivery` |
| `FINAL_ORDER_STATUSES` | `completed`, `rejected`, `cancelled` |
| `FULFILLMENT_TYPES` | `pickup`, `delivery` |
| `PAYMENT_METHODS` | `zaad`, `edahab`, `cash` |
| `PAYMENT_STATUS` | `pending`, `submitted`, `confirmed`, `rejected`, `refunded` |
| `CUISINES` | `somali`, `grill`, `fast_food`, `cafe`, `breakfast`, `juice_desserts` |
| `WEEKDAYS` | `0`–`6` (0 = Sunday) |

## 3. Collections

### 3.1 `users`
| Field | Type | Rules |
|---|---|---|
| name | String | required, trim, 2–60 |
| phone | String | required, unique, E.164 |
| email | String | optional, lowercase, trim, unique **sparse** |
| passwordHash | String | required, `select: false` |
| role | String | enum `ROLES`, required, default `customer` |
| restaurant | ObjectId → restaurants | required if `role = admin`; absent for customers |
| addresses | [Address] | customers only; max 10 |
| isActive | Boolean | default `true` |
| lastLoginAt | Date | |

**Address (subdocument, has `_id`)**
| Field | Type | Rules |
|---|---|---|
| label | String | required, e.g. "Home", "Office", ≤ 30 |
| city | String | default `Borama` |
| district | String | required, e.g. "Sheikh Osman", "Central Borama", "Qoorgaab" |
| street | String | optional |
| landmark | String | required — Somaliland addresses are landmark-based ("Near the main market") |
| notes | String | optional, ≤ 200 |
| isDefault | Boolean | only one `true` per user (enforced in service) |

Indexes: `{ phone: 1 }` unique · `{ email: 1 }` unique sparse · `{ role: 1, restaurant: 1 }`.

### 3.2 `restaurants`
| Field | Type | Rules |
|---|---|---|
| name | String | required, 2–80 |
| slug | String | required, unique, lowercase |
| description | String | ≤ 500 |
| coverImageUrl | String | |
| logoUrl | String | |
| cuisines | [String] | enum `CUISINES`, 1–3 |
| phone | String | required, E.164 |
| email | String | optional |
| address | `{ city, district, street, landmark }` | city default `Borama` |
| openingHours | [`{ day: 0–6, open: "HH:mm", close: "HH:mm", closed: Boolean }`] | exactly 7 entries; `close` may be < `open` (past midnight) |
| isAcceptingOrders | Boolean | manual open/closed toggle, default `true` |
| isFeatured | Boolean | default `false` (set by seed/script) |
| isActive | Boolean | default `true` (hidden from customers if false) |
| fulfillment | `{ pickupEnabled: Boolean, deliveryEnabled: Boolean, deliveryFeeCents: Int, minOrderCents: Int, deliveryAreaNote: String, avgPrepMinutes: Int }` | at least one of pickup/delivery enabled; avgPrepMinutes 5–120, default 20 |
| paymentMethods | `{ zaad: { enabled, merchantNumber }, edahab: { enabled, merchantNumber }, cash: { enabled } }` | merchantNumber required when enabled — this is the **public** number customers pay to, not an API credential |
| menuCategories | [`{ _id, name, sortOrder }`] | name unique within restaurant, ≤ 20 categories |
| rating | `{ average: Number (0–5, 1 decimal), count: Int }` | updated by order rating service |

Indexes: `{ slug: 1 }` unique · `{ isActive: 1, isFeatured: 1 }` · `{ cuisines: 1 }` · text index `{ name: 'text', description: 'text' }`.

Derived (not stored): `isOpenNow` = `isAcceptingOrders && within openingHours (Africa/Mogadishu)` — computed in `utils/time.js` (Main Agent) and added to responses.

### 3.3 `menuitems`
| Field | Type | Rules |
|---|---|---|
| restaurant | ObjectId → restaurants | required |
| categoryId | ObjectId | required; must exist in `restaurant.menuCategories` (checked in service) |
| name | String | required, 2–80 |
| description | String | ≤ 300 |
| priceCents | Int | required, 10–100000 |
| compareAtPriceCents | Int | optional; if set must be > `priceCents` → item appears in "Special offers" |
| imageUrl | String | |
| isAvailable | Boolean | default `true` |
| isDeleted | Boolean | default `false` (soft delete) |
| sortOrder | Int | default 0 |
| orderCount | Int | default 0; incremented by quantity when an order is **completed** (drives "Popular meals") |

Indexes: `{ restaurant: 1, categoryId: 1, sortOrder: 1 }` · `{ restaurant: 1, isDeleted: 1, isAvailable: 1 }` · `{ orderCount: -1 }` · text index `{ name: 'text', description: 'text' }`.

### 3.4 `orders`
| Field | Type | Rules |
|---|---|---|
| orderNumber | String | unique, format `SD-YYMMDD-NNNN` (daily counter) |
| customer | ObjectId → users | required |
| restaurant | ObjectId → restaurants | required |
| idempotencyKey | String | required, 8–64 chars |
| items | [OrderItem] | 1–30 |
| subtotalCents | Int | required |
| deliveryFeeCents | Int | default 0 |
| totalCents | Int | required = subtotal + deliveryFee |
| fulfillmentType | String | enum `FULFILLMENT_TYPES` |
| deliveryAddress | Address snapshot (no `_id`, no `isDefault`) | required iff delivery |
| contact | `{ name, phone }` | required (snapshot at order time) |
| customerNote | String | ≤ 300 |
| status | String | enum `ORDER_STATUS`, default `pending` |
| statusHistory | [`{ status, at: Date, by: ObjectId, byRole: String, note: String }`] | append-only |
| estimatedReadyAt | Date | set on accept |
| rejectionReason / cancellationReason | String | |
| cancelledBy | String | `customer` \| `admin` |
| paymentMethod | String | enum `PAYMENT_METHODS` |
| paymentStatus | String | enum `PAYMENT_STATUS` — **denormalized copy** of `payments.status`, written only by `payment.service` |
| payment | ObjectId → payments | |
| rating | Int | 1–5, only when `completed`, once |
| completedAt | Date | |

**OrderItem (snapshot)**: `{ menuItem: ObjectId, name: String, imageUrl: String, unitPriceCents: Int, quantity: Int 1–50, specialInstructions: String ≤ 200, lineTotalCents: Int }`

Indexes: `{ orderNumber: 1 }` unique · `{ customer: 1, idempotencyKey: 1 }` unique · `{ restaurant: 1, status: 1, createdAt: -1 }` · `{ customer: 1, createdAt: -1 }` · `{ restaurant: 1, createdAt: -1 }` (dashboard) · `{ restaurant: 1, customer: 1 }` (admin customers).

### 3.5 `payments`
| Field | Type | Rules |
|---|---|---|
| order | ObjectId → orders | required, unique |
| restaurant | ObjectId → restaurants | required |
| customer | ObjectId → users | required |
| method | String | enum `PAYMENT_METHODS` |
| amountCents | Int | = order.totalCents |
| currency | String | `USD` |
| status | String | enum `PAYMENT_STATUS`, default `pending` |
| provider | String | `manual` \| `mock` \| future provider id |
| transactionRef | String | trimmed, uppercase, 4–40; zaad/edahab only |
| payerPhone | String | E.164, phone the customer paid from |
| refActive | Boolean | `true` while status ∈ {submitted, confirmed, refunded}; `false` after rejection |
| submittedAt / reviewedAt / refundedAt | Date | |
| reviewedBy | ObjectId → users | admin who confirmed/rejected |
| rejectionReason | String | |
| reviewNote | String | ≤ 300; admin note when confirming or marking refunded (added 2026-12-08) |
| attempts | [`{ transactionRef, payerPhone, submittedAt, result, reason }`] | history of submissions |
| providerData | Mixed | raw provider response (future); never contains secrets |

Indexes: `{ order: 1 }` unique · `{ restaurant: 1, status: 1, createdAt: -1 }` · `{ method: 1, transactionRef: 1 }` **unique, partialFilterExpression `{ refActive: true }`** (S-12).

### 3.6 `refreshtokens`
`{ user: ObjectId, tokenHash: String (unique), expiresAt: Date, revokedAt: Date, replacedByHash: String, userAgent: String }`
Indexes: `{ tokenHash: 1 }` unique · `{ user: 1 }` · TTL `{ expiresAt: 1 }, expireAfterSeconds: 0`.

### 3.7 `passwordresets`
`{ user: ObjectId, codeHash: String, expiresAt: Date (10 min), attempts: Int (max 5), usedAt: Date }`
Indexes: `{ user: 1, createdAt: -1 }` · TTL `{ expiresAt: 1 }, expireAfterSeconds: 3600`.

### 3.8 `counters`
`{ _id: String (e.g. "order-261206"), seq: Int }` — incremented atomically with `findOneAndUpdate({ $inc: { seq: 1 } }, { upsert: true, new: true })`.

## 4. Relationships

```
users(admin) ──1:1──▶ restaurants ◀──N:1── menuitems
users(customer) ──1:N──▶ orders ◀──N:1── restaurants
orders ──1:1── payments
```

## 5. Query modules (Subagent 3) — required functions

| Module | Function | Returns |
|---|---|---|
| `catalog.queries.js` | `listRestaurants({ search, cuisine, fulfillment, openNow, now, page, limit })` | restaurants (active) + total |
| | `activeRestaurantById(id)` | one active restaurant or `null` |
| | `visibleMenuItemById(id)` | one item that is not deleted, from an active restaurant, or `null` |
| | `featuredRestaurants(limit)` | |
| | `popularItems(limit)` | available items from active restaurants by `orderCount` desc |
| | `offerItems(limit)` | items with `compareAtPriceCents > priceCents` |
| | `searchAll(q, limit)` | `{ restaurants, items }` |
| | `restaurantMenu(restaurantId)` | `{ restaurant, categories }`: categories with items (not deleted), sorted |
| `dashboard.queries.js` | `todayStats(restaurantId, tz, now?)` | `{ totalOrders, revenueCents, pending, completed, cancelledOrRejected }` — revenue counts **completed orders with confirmed payment** |
| | `salesByDay(restaurantId, days, tz, now?)` | `[{ date: 'YYYY-MM-DD', orders, revenueCents }]` zero-filled |
| | `recentOrders(restaurantId, limit)` | |
| `customer.queries.js` | `restaurantCustomers(restaurantId, { search, page, limit })` | `[{ customer: {id,name,phone,email}, orderCount, totalSpentCents, lastOrderAt }]` |
| | `customerStatsForRestaurant(restaurantId, customerId)` | `{ orderCount, totalSpentCents, lastOrderAt }` (added while building S4-07) |
| | `customerHistoryForRestaurant(restaurantId, customerId, { limit = 50 })` | the newest orders |
| | `paymentHistory(restaurantId, filters)` | not built: `payment.service.findForRestaurant` serves the admin payments list instead |

All functions take `restaurantId` explicitly where scoping applies — they never read it from a request.

## 6. Seed data (Subagent 3) — fictional, Somaliland-familiar

At least 6 restaurants in Borama districts, each with 3–5 categories and 8–15 items, sample customers, and ~60 historical orders across the last 14 days (all statuses) so the dashboard chart has data. Admin passwords come from `SEED_ADMIN_PASSWORD` (seed refuses to run if empty or if `NODE_ENV=production`). Restaurant names must be **fictional** (no real businesses).

Example restaurants: *Barwaaqo Kitchen* (Somali), *Naasa Hablood Grill* (Grill), *Cadaado Café* (Cafe), *Hiddo Breakfast House* (Breakfast), *Dhalanteed Burgers* (Fast food), *Geed Cambe Juice Bar* (Juice & desserts).

Example items and prices (USD):
| Item | Price |
|---|---|
| Bariis iskukaris with goat meat (hilib ari) | $5.00 |
| Bariis with camel meat (hilib geel) | $6.00 |
| Federation (rice & pasta, chicken) | $4.50 |
| Suqaar with sabaayad | $3.50 |
| Canjeero with beer (liver) — breakfast | $2.50 |
| Laxoox with honey & ghee | $1.50 |
| Sambuusa (3 pcs) | $1.00 |
| Maraq (meat soup) | $2.00 |
| Grilled chicken quarter with fries | $4.00 |
| Beef burger with fries | $4.50 |
| Shaah (Somali spiced tea) | $0.50 |
| Fresh mango juice (cambe) | $1.50 |
| Halwo plate | $1.50 |

Delivery fee examples: $0.50–$1.50. Min order: $2.00–$5.00.
