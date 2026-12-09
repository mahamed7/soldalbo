# TASK_ASSIGNMENTS.md

> Owner: **Main Agent**. Status: **DRAFT — awaiting approval.**
> Task IDs are referenced in handoff reports and `DEVELOPMENT_PROGRESS.md`.

---

## 1. Delegation principle

The Main Agent keeps everything that spans modules, touches security, money or order state, or would break others if done wrong. Subagents get modules with a documented contract (API, schema, design spec) and clear file ownership.

## 2. Main Agent — retained tasks

| ID | Task | Why retained |
|---|---|---|
| MA-01 | All `docs/*` and subagent prompts; keep docs in sync with code | Single source of truth |
| MA-02 | Figma design system, both portals, both prototypes (phase D1) | Defines the visual contract for S1 and S4 |
| MA-03 | Server scaffold: `package.json`, `server.js`, `app.js`, `config/*`, `constants/*`, `utils/*`, `routes/index.js`, `.env.example`, lint/format config | Shared architecture |
| MA-04 | Middleware: `authenticate`, `requireRole`, `scopeRestaurant`, `validate`, `rateLimits`, `upload`, `errorHandler`, `notFound` | Security-critical, used by every route |
| MA-05 | Auth: `auth.service`, `token.service`, `auth.controller/routes/schemas`, `changePassword`, forgot/reset with `Notifier` interface + console notifier | Security-critical |
| MA-06 | Order domain: `orderStateMachine`, `order.service` (create with price recomputation, idempotency, availability, counters, transactions), customer order routes, admin order routes | Core business logic, money, multi-module |
| MA-07 | Payment domain: `PaymentProvider` interface, `manual.provider`, `mock.provider`, `payment.service` (submit/confirm/reject/refund, denormalized order status, ref uniqueness), admin payment routes, webhook placeholder | Money + owner-controlled integration boundary |
| MA-08 | `StorageService` interface + local disk implementation | Shared infrastructure |
| MA-09 | Mobile scaffold: `package.json`, `app.json`, `app/_layout.tsx`, `app/index.tsx`, group `_layout.tsx` guards, `theme/*`, `constants/*`, `types/api.ts`, `utils/*` | Shared architecture |
| MA-10 | Mobile `api/client.ts` (envelope, refresh queue), `store/AuthContext.tsx`, `hooks/useAuth.ts`, `api/auth.ts`, `api/orders.ts`, `api/adminOrders.ts`, `api/adminPayments.ts` | Security + contracts for sensitive flows |
| MA-11 | Review every handoff; integrate; resolve conflicts | Supervision |
| MA-12 | Integration testing of both full workflows; final report; deployment guide; payment handoff | Final responsibility |
| MA-13 | Tests for auth, orders, payments (`server/tests/auth|orders|payments`) | Critical paths |

## 3. Subagent 1 — Mobile Frontend Developer (Customer Portal)

| ID | Task | Depends on |
|---|---|---|
| S1-01 | UI component library `src/components/ui/*` per UI_UX_GUIDE §5 (with all states) + a dev-only `app/dev/components.tsx` gallery screen | MA-09 theme |
| S1-02 | Auth screens: welcome, login, register, forgot-password, reset-password, admin-login (UI only; calls `useAuth()` from MA-10) | S1-01, MA-10 |
| S1-03 | `store/CartContext.tsx` (single restaurant, AsyncStorage persistence, replace-cart confirm, clear on order placed) | MA-09 |
| S1-04 | `api/catalog.ts`, `api/profile.ts`, `hooks/customer/*` (React Query) | MA-10 client |
| S1-05 | Customer components `src/components/customer/*` | S1-01 |
| S1-06 | Customer tabs layout + Home, Explore | S1-04, S1-05, S2-01 |
| S1-07 | Restaurant details, Food details, Cart | S1-03, S1-05 |
| S1-08 | Checkout, Order confirmation (+ payment reference form), Order tracking (polling), Orders tab, rating | MA-10 `api/orders.ts`, MA-06/07 |
| S1-09 | Profile, Edit profile, Change password, Addresses list + form | S2-03 |
| S1-10 | Component tests for Button, TextField, QuantityStepper, CartContext | S1-01, S1-03 |

## 4. Subagent 2 — Backend Developer

| ID | Task | Depends on |
|---|---|---|
| S2-01 | Catalog: `catalog.service/controller/routes/schemas` — `/meta/cuisines`, `/restaurants*`, `/menu-items*`, `/search` | MA-03, S3-01, S3-03 |
| S2-02 | Response mappers (`toRestaurantSummary`, `toRestaurant`, `toMenuItem`) in `services/mappers/catalog.mappers.js` incl. `isOpenNow` from `utils/time.js` | MA-03 |
| S2-03 | Customer profile & addresses: `profile.*` — `/me`, `/me/password` (wires MA-05), `/me/addresses*` | MA-04, MA-05 |
| S2-04 | Admin menu & categories: `admin/menu.*` | MA-04, S3-01 |
| S2-05 | Admin uploads route using `StorageService` | MA-08 |
| S2-06 | Admin restaurant settings: `admin/restaurant.*` (profile, availability, fulfillment, payment methods, opening hours validation) | MA-04 |
| S2-07 | Admin dashboard route using S3 queries | S3-04 |
| S2-08 | Admin customers routes using S3 queries | S3-05 |
| S2-09 | Admin profile routes | MA-05 |
| S2-10 | Tests for all of the above (`server/tests/catalog|profile|admin`) incl. tenant isolation cases | all above |

## 5. Subagent 3 — Database & Data Operations

| ID | Task | Depends on |
|---|---|---|
| S3-01 | All Mongoose models per DATABASE_SCHEMA.md with validation, `toJSON` transforms, indexes, `models/index.js` | MA-03 constants |
| S3-02 | `Counter` helper `nextSequence(name)` | S3-01 |
| S3-03 | `queries/catalog.queries.js` | S3-01 |
| S3-04 | `queries/dashboard.queries.js` (aggregations with timezone, zero-filled days) | S3-01 |
| S3-05 | `queries/customer.queries.js` (restaurant customers, history, payment history) | S3-01 |
| S3-06 | `scripts/seed.js` + `scripts/seed-data/*` (6 fictional restaurants, menus, customers, 14 days of orders/payments, local images or placeholder images) | S3-01 |
| S3-07 | `scripts/create-admin.js` (interactive CLI; creates restaurant + admin; password prompted, never echoed) | S3-01 |
| S3-08 | Index verification script `scripts/check-indexes.js` + query performance notes (`explain()` on dashboard & list queries) | S3-03..05 |
| S3-09 | Tests: model validation, unique/partial indexes (incl. transaction-ref rule), query correctness (`server/tests/models|queries`) | all above |

## 6. Subagent 4 — Admin Portal Module Developer + QA

| ID | Task | Depends on |
|---|---|---|
| S4-01 | `server/tests/helpers/*` (in-memory Mongo, factories, auth helpers) — **first task**, shared by everyone | S3-01 |
| S4-02 | `api/admin.ts` + `hooks/admin/*` for dashboard, menu, categories, restaurant, customers, profile, uploads (orders/payments hooks wrap MA-10 functions) | MA-10 |
| S4-03 | Admin components `src/components/admin/*` | S1-01 |
| S4-04 | Admin tabs layout + Dashboard | S4-02, S2-07 |
| S4-05 | Orders list, Order details with all actions (uses MA-10 `adminOrders.ts`) | MA-06 |
| S4-06 | Menu list, Add/Edit item with image upload, Manage categories | S2-04, S2-05 |
| S4-07 | Payments list + details (confirm/reject/refund) | MA-07 |
| S4-08 | Restaurant settings, Customers list/details, Admin profile, More hub | S2-06, S2-08, S2-09 |
| S4-09 | E2E API suites: `tests/e2e/customer-workflow`, `admin-workflow` (full order lifecycle incl. payment) | M2, M3 |
| S4-10 | Security suite `tests/e2e/security` (S-1…S-12 from SYSTEM_ARCHITECTURE §9) | M3 |
| S4-11 | Manual mobile test scripts + regression checklist; maintain `TESTING_REPORT.md` results section; bug reports | M4 |

## 7. File ownership matrix (summary)

| Path | Owner | Others may edit? |
|---|---|---|
| `docs/**` | Main | No — propose changes |
| `server/package.json`, `mobile/package.json`, `app.json`, `.env.example` | Main | No — request deps in handoff |
| `server/src/{server,app}.js`, `config/`, `constants/`, `middleware/`, `utils/`, `routes/index.js`, `routes/admin/index.js` | Main | No |
| `server/src/services/{auth,token,order,orderStateMachine}*`, `services/payment/`, `services/notify/`, `services/storage/` | Main | No |
| `server/src/{controllers,routes,validators}/` for auth, orders, payments, webhooks, admin orders/payments | Main | No |
| `server/src/models/`, `server/src/queries/`, `server/scripts/` | S3 | Model changes need Main approval |
| `server/src/{controllers,routes,validators,services}/` for catalog, profile, admin menu/restaurant/customers/dashboard/profile/upload; `services/mappers/` | S2 | — |
| `server/tests/helpers/`, `server/tests/e2e/` | S4 | Others read-only |
| `server/tests/<module>/` | owner of the module | — |
| `mobile/app/_layout.tsx`, `app/index.tsx`, `app/(auth)/_layout.tsx`, `app/(customer)/_layout.tsx`, `app/(admin)/_layout.tsx` | Main | No |
| `mobile/src/{theme,constants,types,utils}/`, `src/store/AuthContext.tsx`, `src/hooks/useAuth.ts`, `src/api/{client,auth,orders,adminOrders,adminPayments}.ts` | Main | No |
| `mobile/src/components/ui/`, `components/customer/`, `src/store/CartContext.tsx`, `src/api/{catalog,profile}.ts`, `src/hooks/customer/`, `app/(auth)/*` screens, `app/(customer)/**` (except group `_layout.tsx`) | S1 | S4 may *request* UI kit changes via Main |
| `mobile/src/components/admin/`, `src/api/admin.ts`, `src/hooks/admin/`, `app/(admin)/**` (except group `_layout.tsx`) | S4 | — |
| `docs/TESTING_REPORT.md` results section | S4 (via handoff; Main merges) | — |

## 8. Dependency order (critical path)

```
MA-03 constants ─▶ S3-01 models ─▶ S4-01 test helpers ─▶ everyone's tests
MA-03/04/05 core+auth ─▶ S2-* endpoints ─▶ S1/S4 screens
MA-09/10 mobile shell ─▶ S1-01 UI kit ─▶ S1 screens, S4-03 admin components
MA-06/07 orders+payments ─▶ S1-08 checkout/tracking, S4-05/07 admin orders/payments ─▶ S4-09 E2E
```

Until a dependency lands, consumers build against the documented contract (mock data matching `API_DOCUMENTATION.md` shapes in `__mocks__` within their own folders), never against invented endpoints.
