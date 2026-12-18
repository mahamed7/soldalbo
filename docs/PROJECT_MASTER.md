# PROJECT_MASTER.md — SoDalbo

> Single source of truth for scope, decisions and team rules.
> Owner: **Main Agent**. Status: **Approved for build — owner chose the defaults for D-10, D-11, D-12 and D-15 on 2026-12-08.**
> Last updated: 2026-12-08

---

## 1. Product summary

**SoDalbo** ("dalbo" is Somali for "order"; the final name, chosen by the owner on 2026-12-08, replacing the working name Qado) is a mobile restaurant ordering and management app for Somaliland, launching first in **Borama** (Awdal region), where the team is based.

One Expo app, **two portals**:

| Portal | Users | Purpose |
|---|---|---|
| **Customer Portal** | Registered customers | Discover restaurants, browse menus, order (pickup or restaurant delivery), pay (ZAAD / eDahab / cash), track orders |
| **Admin Portal** | Restaurant owners / authorized restaurant admins (one restaurant per admin) | Process orders, manage menu, verify payments, manage restaurant settings, view customers |

There is **no** driver app, driver marketplace, logistics system, super-admin portal or AI feature.

## 2. User roles

| Role | How the account is created | Scope |
|---|---|---|
| `customer` | Self-registration in the app | Own profile, addresses, orders |
| `admin` | Provisioned by the project team with a CLI script (`npm run create-admin`) | Exactly one restaurant (`user.restaurant`); every admin query is scoped to it |

## 3. Scope

### In scope (MVP)
- Customer auth: register, login, forgot/reset password, logout.
- Home (greeting, search, featured restaurants, cuisine categories, popular meals, special offers).
- Restaurant discovery with search, cuisine filter, fulfillment filter, open/closed indicator.
- Restaurant details, menu categories, food details, quantity, special instructions.
- Cart with dishes from any number of restaurants (persisted on device); each restaurant is checked out as its own order.
- Checkout: contact info, pickup / restaurant delivery, address, payment method, summary.
- Payment: ZAAD / eDahab with **manually submitted transaction reference verified by the restaurant admin**; cash when the restaurant enables it.
- Order confirmation, status timeline, payment status, cancel while pending, 1–5 star rating after completion.
- Profile, edit profile, saved addresses, order history.
- Admin: login, dashboard (today's KPIs, recent orders, 7-day sales chart), order management (accept/reject/status updates, filters), menu management (CRUD, image upload, availability, optional "original price" for offers), payment management (confirm/reject references, mark cash received, mark refunded, history), restaurant settings (info, image, contacts, hours, open/closed toggle, pickup/delivery settings, enabled payment methods), customers (who ordered from this restaurant), admin profile.

### Out of scope (explicitly)
- Driver portal, rider tracking, maps/live GPS, dispatch.
- Automatic payment verification (until the owner integrates a provider — see `PAYMENT_INTEGRATION_GUIDE.md`).
- Super-admin / platform portal (restaurants are provisioned by script).
- Push notifications (stretch goal only, after M5 if time allows).
- Chat, reviews with text, loyalty, coupons, AI recommendations, web dashboard.

## 4. Technology stack

| Layer | Technology | Key libraries (approved list) |
|---|---|---|
| Mobile | React Native + Expo (latest SDK at M1), **TypeScript** | expo-router, @tanstack/react-query, axios, react-hook-form, zod, @hookform/resolvers, expo-secure-store, @react-native-async-storage/async-storage, expo-image, expo-image-picker, @expo-google-fonts/poppins, @expo/vector-icons, react-native-svg |
| Backend | Node.js (LTS) + Express, **JavaScript (CommonJS)** | mongoose, bcryptjs, jsonwebtoken, zod, helmet, cors, express-rate-limit, multer, morgan, dotenv |
| Database | MongoDB (local or Atlas) | Mongoose ODM |
| Testing | Jest | supertest, mongodb-memory-server (server); jest-expo + @testing-library/react-native (mobile, critical components only) |
| Version control | GitHub — **operated only by the project owner** | — |

Any library not on this list requires Main Agent approval (request it in the handoff report).

## 5. Key architecture decisions

| ID | Decision | Status |
|---|---|---|
| D-01 | One Expo app with both portals; role decides which route group loads. Admin login is a separate screen reached from the Welcome screen. | Proposed |
| D-02 | Monorepo: `mobile/`, `server/`, `docs/`. No shared npm package; enums are mirrored in `server/src/constants` and `mobile/src/constants`, both owned by the Main Agent. | Proposed |
| D-03 | Money stored as **integer cents** (`priceCents`), currency USD; formatted only in the UI. | Proposed |
| D-04 | Server **always recomputes prices** from the database on order creation; client prices are ignored. | Proposed |
| D-05 | Order items and delivery address are **snapshotted** into the order. | Proposed |
| D-06 | Payments for ZAAD/eDahab use **manual reference verification** by the restaurant admin behind a `PaymentProvider` interface so a real provider can be plugged in later by the owner. | Proposed |
| D-07 | Auth: short-lived JWT access token (15 min) + rotating opaque refresh token (30 days, stored hashed). Tokens stored on device in `expo-secure-store`. | Proposed |
| D-08 | Live order updates via **polling** (React Query `refetchInterval`) — no WebSockets. | Proposed |
| D-09 | Images stored on server disk (`server/uploads`) behind a `StorageService` interface (swappable for cloud storage later). | Proposed |
| D-10 | Password-reset codes go through a `Notifier` interface. Development: printed to the server console. Production channel (SMS gateway or email) is chosen and configured by the **owner**. | **Approved (owner, 2026-12-08)** |
| D-11 | Restaurants + admin accounts are created by script (no super-admin portal). | **Approved (owner, 2026-12-08)** |
| D-12 | Admin "Customers" screen lists only customers who ordered from that admin's restaurant (privacy). | **Approved (owner, 2026-12-08)** |
| D-13 | Ratings: customer may give 1–5 stars to a completed order; restaurant rating = average. No text reviews. | Proposed |
| D-14 | "Special offers" = menu items with `compareAtPriceCents > priceCents` set by the admin. No coupon system. | Proposed |
| D-15 | Brand orange `#F47B35` with white text measures ~2.7:1 contrast (below WCAG AA). Buttons keep the brand fill as specified; orange **text** on light backgrounds uses `#B84E14` (≈5.1:1). | **Approved (owner, 2026-12-08)** |
| D-16 | Timezone for opening hours: `Africa/Mogadishu` (UTC+3, same as Somaliland). | Proposed |

## 6. Team

| Agent | Role | Primary ownership |
|---|---|---|
| **Main Agent** | Lead architect, primary developer, reviewer, integrator | Architecture, docs, server core, auth, orders, payments, tenant isolation, mobile app shell/auth/API client, theme tokens, Figma design system, final integration |
| **Subagent 1** | Mobile Frontend Developer | UI component library + all Customer Portal screens |
| **Subagent 2** | Backend Developer | Catalog, profile/addresses, admin menu/restaurant/customers/profile/upload/dashboard endpoints |
| **Subagent 3** | Database & Data Operations | Mongoose models, indexes, seed data, aggregation/query modules |
| **Subagent 4** | Admin UI Module Developer + QA | All Admin Portal screens + end-to-end, regression and security test suites |

Details: `TASK_ASSIGNMENTS.md`. Prompts: `docs/agent-prompts/`.

## 7. Milestones (summary)

| Milestone | Target | Content |
|---|---|---|
| M0 — Approval & setup | Week 0 | Owner approves plan, creates GitHub repo, decides D-10/D-11/D-12/D-15 |
| D1 — Design | Week 1 | Figma design system, both portals, clickable prototypes (Main Agent) |
| M1 — Foundation | Weeks 1–2 | Server core + auth, models + seed, UI kit, app shell + auth screens |
| M2 — Customer flow | Weeks 3–4 | Catalog, cart, checkout, orders, payments, tracking |
| M3 — Admin flow | Weeks 5–6 | Admin screens, order processing, payment verification, menu/restaurant management |
| M4 — Integration & testing | Weeks 7–8 | Full workflows, regression, security tests, bug fixing |
| M5 — Final delivery | Weeks 9–10 | Docs complete, demo data, deployment guide, payment handoff, defense prep |

Tracked in `DEVELOPMENT_PROGRESS.md`.

## 8. Ground rules

1. **GitHub is human-controlled.** No agent commits, pushes, merges or claims to have done so. Agents deliver complete files with exact paths; the owner transfers them.
2. **Payment credentials are owner-controlled.** No agent requests, invents, hardcodes or configures real payment credentials. Only placeholder env var names and mock/manual providers.
3. **One structure.** Nobody invents folders. Structural changes are proposed to the Main Agent first.
4. **Contract first.** Endpoints, schemas and enums come from the docs. A change goes through the Main Agent and the docs are updated in the same handoff.
5. **Nothing is "done" without verification.** Generated code is not complete code; completion requires the tests in `TESTING_REPORT.md`.
6. **Every subagent task ends with a Task Handoff Report** (template in `INTEGRATION_GUIDE.md`).

## 9. Document index

| Document | Purpose |
|---|---|
| `PROJECT_MASTER.md` | Scope, decisions, rules (this file) |
| `SYSTEM_ARCHITECTURE.md` | Architecture, folder structure, flows, security |
| `DATABASE_SCHEMA.md` | Collections, fields, indexes, enums |
| `API_DOCUMENTATION.md` | REST contract |
| `UI_UX_GUIDE.md` | Design system, screens, navigation, prototype flows |
| `TASK_ASSIGNMENTS.md` | Work split, file ownership, dependencies |
| `DEVELOPMENT_PROGRESS.md` | Milestone tracker, decision and change log |
| `INTEGRATION_GUIDE.md` | Handoff process, review checklist, setup |
| `TESTING_REPORT.md` | Test strategy, cases, results |
| `PAYMENT_INTEGRATION_GUIDE.md` | Payment architecture and owner handoff |
| `agent-prompts/*.md` | Initialization prompts for Subagents 1–4 |
