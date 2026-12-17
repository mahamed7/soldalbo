# SYSTEM_ARCHITECTURE.md

> Owner: **Main Agent**. Status: **DRAFT — awaiting approval.** Subagents must not change this file; propose changes in a handoff report.

---

## 1. High-level architecture

```
┌──────────────────────────── Expo app (Android first) ────────────────────────────┐
│  expo-router                                                                      │
│   app/(auth)      Welcome, Login, Register, Forgot/Reset, Admin Login            │
│   app/(customer)  Bottom tabs: Home · Explore · Orders · Profile  + stack screens │
│   app/(admin)     Bottom tabs: Dashboard · Orders · Menu · More   + stack screens │
│                                                                                    │
│  src/store/AuthContext  ── tokens in expo-secure-store, role → route group        │
│  src/store/CartContext  ── single-restaurant cart in AsyncStorage                 │
│  src/api/client.ts      ── axios, auth header, 401 → refresh → retry, envelope    │
│  React Query            ── caching, polling (order tracking, admin orders)        │
└───────────────────────────────────────┬───────────────────────────────────────────┘
                                        │ HTTPS  JSON  /api/v1
┌───────────────────────────────────────▼───────────────────────────────────────────┐
│ Express server                                                                     │
│  helmet · cors · json(100kb) · morgan · rate limits                               │
│  routes → validate(zod) → authenticate → requireRole → scopeRestaurant → controller│
│  controllers (thin) → services (business rules) → models/queries (Mongoose)       │
│  services/payment/  PaymentProvider interface: manual (default) · mock (tests)    │
│                     · <provider> adapters added later by the owner                │
│  services/storage/  local disk (default)                                          │
│  services/notify/   console (dev) · owner-configured channel (prod)               │
│  errorHandler → { success:false, error:{ code, message, details } }               │
└───────────────────────────────────────┬───────────────────────────────────────────┘
                                        │
                               ┌────────▼────────┐
                               │    MongoDB      │ users, restaurants, menuitems,
                               │                 │ orders, payments, refreshtokens,
                               └─────────────────┘ passwordresets, counters
```

Layer rules:
- **Controllers** parse the request and shape the response. No business rules, no direct multi-document logic.
- **Services** hold business rules (state machines, price calculation, authorization beyond role).
- **Models / query modules** hold persistence and aggregations. No HTTP objects inside.
- **Mobile screens** never call axios directly — only functions in `src/api/*` through React Query hooks in `src/hooks/*`.

## 2. Master folder structure

```
sodalbo/
├── README.md
├── docs/                                  # all project docs (Main Agent)
│   └── agent-prompts/
├── server/
│   ├── package.json                       # Main Agent (deps added only via approval)
│   ├── .env.example                       # Main Agent
│   ├── jest.config.js
│   ├── scripts/
│   │   ├── seed.js                        # S3
│   │   ├── seed-data/                     # S3 (restaurants, menu items, images)
│   │   └── create-admin.js                # S3 (reviewed by Main)
│   ├── uploads/                           # runtime, gitignored
│   ├── src/
│   │   ├── server.js                      # Main — boot, DB connect, listen
│   │   ├── app.js                         # Main — express app, middleware, routes mount
│   │   ├── config/        env.js, db.js   # Main
│   │   ├── constants/     roles.js, orderStatus.js, payment.js, cuisines.js, index.js   # Main
│   │   ├── middleware/    authenticate.js, requireRole.js, scopeRestaurant.js,
│   │   │                  validate.js, rateLimits.js, upload.js, errorHandler.js, notFound.js  # Main
│   │   ├── utils/         ApiError.js, asyncHandler.js, respond.js, pagination.js,
│   │   │                  money.js, phone.js, time.js                                # Main
│   │   ├── models/        User.js, Restaurant.js, MenuItem.js, Order.js, Payment.js,
│   │   │                  RefreshToken.js, PasswordReset.js, Counter.js, index.js   # S3 (schema per DATABASE_SCHEMA.md)
│   │   ├── queries/       dashboard.queries.js, catalog.queries.js, customer.queries.js  # S3
│   │   ├── validators/    auth.schemas.js, order.schemas.js, payment.schemas.js       # Main
│   │   │                  catalog.schemas.js, profile.schemas.js, admin.*.schemas.js  # S2
│   │   ├── services/
│   │   │   ├── auth.service.js, token.service.js                                      # Main
│   │   │   ├── order.service.js, orderStateMachine.js                                 # Main
│   │   │   ├── payment/   PaymentProvider.js, manual.provider.js, mock.provider.js,
│   │   │   │              payment.service.js, index.js                                # Main
│   │   │   ├── notify/    Notifier.js, console.notifier.js                            # Main
│   │   │   ├── storage/   StorageService.js, local.storage.js                         # Main
│   │   │   ├── catalog.service.js, profile.service.js                                 # S2
│   │   │   └── admin/     menu.service.js, restaurant.service.js, customer.service.js  # S2
│   │   ├── controllers/
│   │   │   ├── auth.controller.js, order.controller.js, payment.controller.js,
│   │   │   │   webhook.controller.js                                                  # Main
│   │   │   ├── catalog.controller.js, profile.controller.js                           # S2
│   │   │   └── admin/  orders.controller.js, payments.controller.js                   # Main
│   │   │               dashboard.controller.js, menu.controller.js,
│   │   │               restaurant.controller.js, customers.controller.js,
│   │   │               profile.controller.js, upload.controller.js                    # S2
│   │   └── routes/
│   │       ├── index.js                                                               # Main
│   │       ├── auth.routes.js, order.routes.js, webhook.routes.js                     # Main
│   │       ├── catalog.routes.js, profile.routes.js                                   # S2
│   │       └── admin/  index.js, orders.routes.js, payments.routes.js                 # Main
│   │                   dashboard.routes.js, menu.routes.js, restaurant.routes.js,
│   │                   customers.routes.js, profile.routes.js, upload.routes.js       # S2
│   └── tests/
│       ├── helpers/        db.js, factories.js, auth.js                               # S4 (Main reviews)
│       ├── auth/, orders/, payments/                                                  # Main
│       ├── catalog/, profile/, admin/                                                 # S2
│       ├── models/, queries/                                                          # S3
│       └── e2e/            customer-workflow, admin-workflow, security, regression     # S4
└── mobile/
    ├── package.json                       # Main Agent
    ├── app.json                           # Main Agent
    ├── .env.example                       # EXPO_PUBLIC_API_URL
    ├── app/
    │   ├── _layout.tsx                    # Main — providers (QueryClient, Auth, Cart, fonts)
    │   ├── index.tsx                      # Main — redirect by auth state + role
    │   ├── dev/components.tsx             # S1 — dev-only component gallery (hidden in production)
    │   ├── (auth)/
    │   │   ├── _layout.tsx                # Main
    │   │   └── welcome, login, register, forgot-password, reset-password, admin-login .tsx   # S1
    │   ├── (customer)/
    │   │   ├── _layout.tsx                # Main — guard: role === customer
    │   │   ├── (tabs)/_layout.tsx         # S1 — bottom nav
    │   │   ├── (tabs)/ home, explore, orders, profile .tsx                           # S1
    │   │   ├── restaurant/[id].tsx, food/[id].tsx, cart.tsx, checkout.tsx            # S1
    │   │   ├── order/[id].tsx (tracking), order/confirmation/[id].tsx               # S1
    │   │   └── profile/ edit.tsx, addresses.tsx, address-form.tsx                    # S1
    │   └── (admin)/
    │       ├── _layout.tsx                # Main — guard: role === admin
    │       ├── (tabs)/_layout.tsx         # S4 — bottom nav
    │       ├── (tabs)/ dashboard, orders, menu, more .tsx                            # S4
    │       ├── orders/[id].tsx                                                       # S4
    │       ├── menu/ new.tsx, [id].tsx, categories.tsx                               # S4
    │       ├── payments/ index.tsx, [id].tsx                                         # S4
    │       ├── restaurant.tsx, customers/index.tsx, customers/[id].tsx, profile.tsx  # S4
    └── src/
        ├── theme/        colors.ts, typography.ts, spacing.ts, shadows.ts, index.ts  # Main
        ├── constants/    orderStatus.ts, payment.ts, cuisines.ts                     # Main
        ├── types/        api.ts (response + entity types)                            # Main
        ├── api/          client.ts, auth.ts, orders.ts, adminOrders.ts, adminPayments.ts  # Main
        │                 catalog.ts, profile.ts                                      # S1
        │                 admin.ts (dashboard, menu, restaurant, customers, profile, upload) # S4
        ├── store/        AuthContext.tsx                                             # Main
        │                 CartContext.tsx                                             # S1
        ├── hooks/        customer/*  (S1)   admin/*  (S4)   useAuth.ts (Main)
        ├── components/
        │   ├── ui/        Button, TextField, PasswordField, PhoneField, SearchBar, Card,
        │   │              Chip, StatusBadge, PaymentBadge, QuantityStepper, Screen, AppHeader,
        │   │              SectionHeader, EmptyState, LoadingState (skeletons), ErrorState,
        │   │              ConfirmDialog, Toast, Avatar, PriceText, Divider, ListItem     # S1
        │   ├── customer/  RestaurantCard, RestaurantCardCompact, FoodCard, FoodRow,
        │   │              CategoryPill, OfferBanner, CartItemRow, OrderCard,
        │   │              OrderTimeline, PaymentMethodOption, FulfillmentToggle,
        │   │              ViewCartBar                                                # S1
        │   └── admin/     StatCard, SalesChart, AdminOrderCard, OrderItemsList,
        │                  StatusUpdateSheet, MenuItemRow, ImagePickerField,
        │                  HoursEditor, PaymentRow, CustomerRow                       # S4
        └── utils/        formatMoney.ts, formatDate.ts, phone.ts                     # Main
```

**Rule:** a file not listed here is created only after the Main Agent approves it (include it in the handoff report as a "proposed new file").

## 3. Authentication & authorization

### Tokens
| Token | Format | Lifetime | Storage |
|---|---|---|---|
| Access | JWT HS256 `{ sub, role, restaurant? }`, secret `JWT_ACCESS_SECRET` | 15 min | Memory + secure store |
| Refresh | 64 random bytes (hex), stored as SHA-256 hash in `refreshtokens` | 30 days, rotated on every use | `expo-secure-store` |

- Refresh rotation: each `/auth/refresh` revokes the presented token and issues a new pair. Presenting an already-revoked token revokes **all** of that user's refresh tokens (reuse detection).
- Passwords: bcryptjs, cost 12. Policy: ≥ 8 chars, at least one letter and one digit.
- Login identifier: phone (normalized to `+252…`) or email.
- Customer login endpoint rejects admins and vice versa (`/auth/login` vs `/auth/admin/login`) — portals are strictly separated.
- Mobile `client.ts`: on 401 `TOKEN_EXPIRED` → single in-flight refresh → retry once → on failure, clear session and route to Welcome.

### Authorization middleware chain
```
authenticate        → verifies JWT, loads user (isActive), sets req.user
requireRole('admin')→ 403 FORBIDDEN otherwise
scopeRestaurant     → sets req.restaurantId = req.user.restaurant; every admin query MUST filter by it
```
Tenant isolation rule: **any admin read/write of orders, payments, menu items, customers or restaurant must include `restaurant: req.restaurantId` in the query.** Accessing another restaurant's document returns `404 NOT_FOUND` (not 403, to avoid leaking existence). Covered by S4 security tests.

## 4. Order lifecycle

### State machine (`server/src/services/orderStateMachine.js`, Main Agent)

```
            ┌────────── customer cancel ──────────┐
            │                                      ▼
 [pending] ─┼─ admin accept ─▶ [accepted] ─▶ [preparing] ─┬─ pickup ──▶ [ready_for_pickup] ─┐
            │                      │              │        └─ delivery ▶ [out_for_delivery] ─┼─▶ [completed]
            └─ admin reject ─▶ [rejected]         │                                          │
                                   └──── admin cancel (reason) ──▶ [cancelled]               │
                                                                    (payment must be confirmed)
```

| From | To | Actor | Conditions |
|---|---|---|---|
| pending | accepted | admin | optional `estimatedReadyMinutes` |
| pending | rejected | admin | `reason` required |
| pending | cancelled | customer | — |
| accepted / preparing | cancelled | admin | `reason` required |
| accepted | preparing | admin | — |
| preparing | ready_for_pickup | admin | `fulfillmentType = pickup` |
| preparing | out_for_delivery | admin | `fulfillmentType = delivery` |
| ready_for_pickup / out_for_delivery | completed | admin | payment `confirmed`; for cash, request may include `confirmCashReceived: true` which confirms the cash payment in the same transaction |

Every transition appends to `order.statusHistory` `{ status, at, by, note }`. Invalid transitions → `409 INVALID_STATUS_TRANSITION`.

### Order creation (`order.service.createOrder`, Main Agent)
1. Require `Idempotency-Key` header; if `(customer, key)` exists, return that order.
2. Load restaurant: must exist, `isAcceptingOrders`, open now (`openingHours`, `Africa/Mogadishu`).
3. Validate fulfillment is enabled; delivery requires address; delivery adds `deliveryFeeCents`.
4. Validate payment method enabled for restaurant.
5. Load all menu items by id **and** `restaurant`; all must exist, not deleted, `isAvailable`.
6. Compute lines from DB prices; subtotal; enforce `minOrderCents`; total.
7. In a MongoDB transaction (replica set / Atlas) — or ordered writes with compensating delete when transactions are unavailable locally: create Order (status `pending`, `orderNumber` from Counter) and Payment (status `pending`).
8. Return order with payment instructions (merchant number for ZAAD/eDahab).

## 5. Payment flow (summary — full detail in `PAYMENT_INTEGRATION_GUIDE.md`)

```
ZAAD / eDahab (manual verification):
 order placed → payment.pending
   customer pays merchant number via mobile money on their phone, then enters transaction reference
 → POST /orders/:id/payment-reference → payment.submitted
 → admin checks their merchant account/SMS → confirm → payment.confirmed
                                           → reject (reason) → payment.rejected → customer may resubmit

Cash:
 order placed → payment.pending → admin confirms cash on completion → payment.confirmed

Refund (order rejected/cancelled after payment confirmed):
 payment.confirmed → admin "mark refunded" after refunding outside the app → payment.refunded
```
The app never states a payment is successful unless `payment.status === 'confirmed'`. The UI copy for `submitted` is "Awaiting restaurant verification".

## 6. Real-time strategy (polling)

| Screen | Interval | Condition |
|---|---|---|
| Customer order tracking | 15 s | order not in a final state (`completed`, `rejected`, `cancelled`) |
| Customer Orders tab (active list) | 30 s | screen focused |
| Admin Orders list | 20 s | screen focused |
| Admin Dashboard | 60 s | screen focused |

Use React Query `refetchInterval` + `refetchOnWindowFocus` / `useFocusEffect`. No WebSockets in MVP.

## 7. Images
- Upload: `POST /api/v1/admin/uploads` (multipart field `image`), JPEG/PNG/WebP, ≤ 3 MB, filename randomized, MIME checked by magic bytes and extension.
- Served from `/uploads/<file>` (static, `Cache-Control: public, max-age=604800`).
- Stored URL is relative (`/uploads/abc.webp`); mobile prefixes `EXPO_PUBLIC_API_URL` origin.
- Local disk is fine for development and the defense demo. For hosted deployment, owner may swap `local.storage.js` for a cloud adapter.

## 8. Environment variables

`server/.env.example` (placeholders only — never real values in the repo):
```
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/sodalbo
JWT_ACCESS_SECRET=change-me-long-random
JWT_ACCESS_TTL=15m
REFRESH_TOKEN_TTL_DAYS=30
CORS_ORIGINS=*
UPLOAD_DIR=uploads
RESTAURANT_TIMEZONE=Africa/Mogadishu
NOTIFIER=console
SEED_ADMIN_PASSWORD=

# Payments — see PAYMENT_INTEGRATION_GUIDE.md. Owner configures. Never commit real values.
PAYMENT_PROVIDER=manual            # manual | mock (tests only) | <future provider>
PAYMENT_ZAAD_API_URL=
PAYMENT_ZAAD_MERCHANT_ID=
PAYMENT_ZAAD_API_KEY=
PAYMENT_EDAHAB_API_URL=
PAYMENT_EDAHAB_MERCHANT_ID=
PAYMENT_EDAHAB_API_KEY=
PAYMENT_WEBHOOK_SECRET=
```
`mobile/.env.example`:
```
EXPO_PUBLIC_API_URL=   # empty in development (found automatically); public https address in release builds
```
`config/env.js` validates env with zod at boot and refuses to start in production with default secrets.

## 9. Security requirements (checked in M4)

| # | Requirement |
|---|---|
| S-1 | All input validated with zod; unknown fields stripped. |
| S-2 | Passwords bcrypt-hashed; never returned; `passwordHash` has `select: false`. |
| S-3 | Rate limits. Failed logins and reset codes: 10 / 15 min per account name and IP, 100 / 15 min per IP. Register: 30 / 15 min per IP. Session renewal: 30 / 15 min per session. Forgot-password: 5 / hour per account name. In-app payment requests: 10 / 15 min per account. Everything: 600 / 15 min per signed-in account, or per IP when signed out (many phones share one IP on mobile networks). |
| S-4 | Tenant isolation on every admin route (section 3). |
| S-5 | Customers can only read/modify their own orders, addresses, payments. |
| S-6 | Server-side price computation; quantities 1–50; max 30 lines per order. |
| S-7 | `helmet`, JSON body limit 100 kb, CORS allow-list in production. |
| S-8 | Upload: type + size checks, random filenames, no path traversal. |
| S-9 | Generic auth errors ("Invalid credentials"); forgot-password always returns 200. |
| S-10 | No secrets in code, logs or responses; error handler hides stack traces in production. |
| S-11 | Mongo query injection prevented (zod types + no raw `req.body` in queries). |
| S-12 | Transaction references unique per payment method while active (prevents reusing one payment for two orders). |

## 10. Error handling

`ApiError(status, code, message, details?)`; `errorHandler` maps Mongoose `ValidationError` → 400, duplicate key → 409, `CastError` → 404, zod → 400 `VALIDATION_ERROR` with `details: [{ path, message }]`. Unknown errors → 500 `INTERNAL_ERROR` (logged with request id).

Mobile: `client.ts` unwraps the envelope and throws `AppError { status, code, message, details }`. Screens show `ErrorState` with retry; forms map `details` to fields.

## 11. Conventions

| Area | Convention |
|---|---|
| Server files | `camelCase` + role suffix: `order.service.js`, `menu.routes.js`; models `PascalCase.js` |
| Mobile files | Components `PascalCase.tsx`; hooks `useThing.ts`; screens follow expo-router lowercase/kebab names |
| API paths | lowercase kebab-case, plural nouns, `/api/v1` prefix |
| JSON fields | `camelCase`; ids as `id` (string) in responses (Mongoose `toJSON` transform) |
| Money | `…Cents` integers |
| Dates | ISO 8601 UTC strings in API; formatted in `Africa/Mogadishu` on device |
| Enums | lowercase snake_case strings (`out_for_delivery`) |
| Lint/format | ESLint + Prettier (2 spaces, single quotes, semicolons, width 100) |
| Commits | Owner's choice; suggested Conventional Commits (`feat(orders): …`) |
