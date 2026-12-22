# DEVELOPMENT_PROGRESS.md

> Owner: **Main Agent**. Updated after every reviewed handoff.
> Status legend: ⬜ Not started · 🟦 In progress · 🟨 In review · 🟥 Changes requested · ✅ Verified (tests pass, integrated)
> "✅" is only used after the tests listed in `TESTING_REPORT.md` pass on the owner's machine or in the reviewed output.

---

## Current phase: **Integration and device testing** (build started 2026-12-08; course Milestone 1 demo on 9 Dec)

The owner approved the defaults for D-10, D-11, D-12 and D-15 on 2026-12-08 and asked the Main Agent to start the build. Nothing is committed: the owner does all GitHub work.

### Build log — 2026-12-08 (Main Agent)

> This log records the start of the build (morning of 8 Dec). For where things stand now, see the task tracker and "What is left, by deadline" below. Since then the scaffold screens and `TempScreens.tsx` were replaced by the real portals and deleted, and the server suite grew from 29 to 197 tests.

Done and checked on the owner's PC (Node 24, local MongoDB 8.3 service):

- `server/`: Express scaffold, env validation, all middleware, the 8 Mongoose models, the auth endpoints, seed and create-admin scripts.
  - `npm test`: 2 suites, **29 tests passing** (auth flows, portal separation, token rotation and reuse detection, password reset, role guard, utils, model rules).
  - `npx eslint .` is clean.
  - `npm run seed` loaded 6 restaurants, 55 menu items, 8 customers, 6 admins and 58 orders over 14 days into the local `sodalbo` database. It includes the prototype's demo order (Amina, Barwaaqo Kitchen, 2× Bariis iskukaris + 1× Fresh mango juice, ZAAD, $12.50, pending).
  - Live check against `npm start`: health, customer login, admin login, wrong-portal rejection, `/auth/me` and refresh all answer as API_DOCUMENTATION §2 says.
- `mobile/`: Expo (blank TypeScript template) with expo-router.
  - Built: theme tokens, constants, types, API client (envelope unwrap, single in-flight refresh), secure token store, AuthContext, root layout with Poppins, and role guards for (auth), (customer) and (admin).
  - Temporary scaffold screens: Welcome, Login, Admin login, Home and Dashboard. Subagents 1 and 4 replace these with the Figma screens.
  - Checked: `npx tsc --noEmit` is clean, `npm test` passes (4 tests), and `npx expo export --platform android` bundles. The phone run with Expo Go is still to do, by the owner.
  - Expo SDK 58 (React 19.3, React Native 0.88). `react-dom` is pinned to the SDK's version because expo-router's web dependencies otherwise pull a mismatched one.
  - `create-expo-app` ran `git init` inside `mobile/` and made a template commit. That nested `.git` was removed so the owner's single repository can track `mobile/`. Template files kept: `AGENTS.md` (Expo's notes for AI agents), `.claude/settings.json` (enables the Expo plugin), and `LICENSE` (Expo's MIT licence for the template; the owner decides whether to keep it).

Proposed new files (not in SYSTEM_ARCHITECTURE §2), for review:
- `server/src/validators/common.js` (shared zod fields)
- `server/src/utils/serialize.js` (response shapes)
- `server/src/utils/slug.js`
- `server/src/models/plugins/toJSON.js`
- `server/scripts/seed-data.js`
- `server/tests/helpers/env.js`
- `mobile/src/api/tokenStore.ts`
- `mobile/src/components/LoadingScreen.tsx`
- `mobile/src/components/dev/TempScreens.tsx` (delete when S1/S4 screens land)

Also: constants live in one `constants/index.js`, not five files. Tests live in `tests/auth/` and `tests/app/`.

Notes and risks for the owner:
- Local MongoDB is standalone, so it has no transactions. The order service (MA-06) will use ordered writes with a compensating delete, as SYSTEM_ARCHITECTURE §4 allows. Atlas or a replica set turns transactions on automatically (`config/db.js` detects it).
- ~~Rate limits are per IP~~ Changed 2026-12-16: signed-in people are counted by account and failed logins by account name and IP, because mobile carriers put many phones behind one IP (S-3).
- `server/.env` was created on this PC with a random JWT secret and a random seed password. It is gitignored; read the password there. `mobile/.env` points at this PC's Wi-Fi address (192.168.11.98).
- `create-admin` takes the password from the ADMIN_PASSWORD environment variable or a hidden prompt, never as an argument.
- Payment provider code is untouched: the webhook returns 501 and `.env.example` has empty placeholders only.

## Milestones

Our own build milestones. The course milestones (BSE 6415) are in the next table.

| Milestone | Weeks | Exit criteria | Status |
|---|---|---|---|
| M0 Approval & setup | 0 | Plan approved; D-10/D-11/D-12/D-15 decided; GitHub repo created by owner; docs committed by owner | 🟦 decisions approved 2026-12-08; repo and commits are the owner's |
| D1 Design | 1 | Figma: foundations, components, all customer + admin screens, both prototypes clickable | ✅ (see design/prototype-links.md). The Figma screens and demo video still show the old name and Hargeisa |
| M1 Foundation | 1–2 | Server boots with env validation; auth endpoints tested; models + seed run; mobile app launches, logs in/out both portals; UI kit gallery complete | ✅ 2026-12-08; register, browse and logout checked by the owner on a phone |
| M2 Customer flow | 3–4 | Customer can browse → cart → checkout → submit reference → see live status (status changed via API/tests) | 🟨 built and tested on the PC; needs a full run on a phone |
| M3 Admin flow | 5–6 | Admin can process an order end-to-end, verify payment, manage menu and settings | 🟨 built and tested on the PC; needs a full run on a phone |
| M4 Integration & testing | 7–8 | E2E + security suites green; manual test scripts executed on 2 Android devices; P1/P2 bugs closed | 🟦 E2E and security suites green; manual device scripts not written yet |
| M5 Final delivery | 9–10 | Docs match code; deployment guide; payment handoff; demo data; defense rehearsal | ⬜ |

### Course milestones (BSE 6415)

| Course milestone | Date | What is graded | Status |
|---|---|---|---|
| Milestone 1 | Wed 9 Dec 2026 | Pitch; one GitHub repo with a commit from every member; ≥ 2 NativeWind screens from ≥ 3 own components; own model in Atlas with CRUD in Postman; individual question | 🟦 app, Postman and pitch deck ready. **Atlas done** (2026-12-08). **Owner:** GitHub repo and member commits, name the third-party API, phone rehearsal. See `docs/milestones/MILESTONE_1_PLAYBOOK.md` |
| Milestone 2 | 23 Dec 2026 | CRUD from the phone with server data; loading, error and empty states; register, login, logout, protected routes | 🟨 built; needs testing on real phones |
| Milestone 3 | 30 Dec 2026 | Third-party API called only through our server, key in `server/.env`, clear failure messages; final demo on a phone; README | 🟦 SifaloPay built and tested against a local stand-in; staging keys and a phone test still needed |

## Task tracker

Updated 2026-12-08 (evening) after checking the code and running the suites on the owner's PC: server 197 tests, mobile tsc + 140 tests, Android export.

| ID | Task | Owner | Milestone | Status | Notes |
|---|---|---|---|---|---|
| MA-01 | Docs & prompts | Main | M0 | 🟨 | Kept in step with the code (rename D-20, Borama D-21). Owner review and commit pending |
| MA-02 | Figma design | Main | D1 | ✅ | Figma file + 2 prototypes + demo video. Still shows Qado and Hargeisa |
| MA-03 | Server scaffold | Main | M1 | ✅ | 2026-12-08; boots, health OK |
| MA-04 | Middleware | Main | M1 | ✅ | authenticate, requireRole, scopeRestaurant, validate, rateLimits, upload, errorHandler |
| MA-05 | Auth | Main | M1 | ✅ | All 8 endpoints; `tests/auth` |
| MA-08 | Storage service | Main | M1 | ✅ | `services/storage/` (local disk for menu photos); `tests/app/storage.test.js` |
| MA-09 | Mobile scaffold + theme | Main | M1 | ✅ | NativeWind 4.2.7 added (D-17); temporary scaffold screens deleted |
| MA-10 | API client + AuthContext | Main | M1 | ✅ | Owner ran register, browse and logout on a phone (Expo Go), 2026-12-08 |
| S1-01 | UI kit | S1 | M1 | ✅ | 30 components in `src/components/ui`; gallery at `app/dev/components.tsx` |
| S1-02 | Auth screens | S1 | M1 | ✅ | Welcome, Login, Register, Admin login, Forgot / Reset password. Welcome and Login fully NativeWind |
| S2-01/02 | Catalog + mappers | S2 | M1 | ✅ | `catalog.routes.js` / `catalog.service.js`; mappers replaced by `utils/serialize.js` |
| S3-01 | Models | S3 | M1 | ✅ | 8 models; model rules tested in `tests/app/core.test.js` |
| S3-02 | Counter helper | S3 | M1 | ✅ | Used for `SD-YYMMDD-NNNN` order numbers |
| S3-03 | Catalog queries | S3 | M1 | ✅ | `queries/catalog.queries.js`; `tests/queries` |
| S3-06 | Seed | S3 | M1 | ✅ | Borama demo data (D-21); reseeded 2026-12-08; seeded on Atlas 2026-12-08 (6 restaurants, 55 items, 58 orders) |
| S3-07 | create-admin CLI | S3 | M1 | 🟨 | Written; not yet run |
| S4-01 | Test helpers | S4 | M1 | ✅ | db (incl. `TEST_REPLSET=1`), factories, auth, orders helpers |
| MA-06 | Orders | Main | M2 | ✅ | `order.service.js` + `orderStateMachine.js`; idempotency key; `tests/orders`, E2E |
| MA-07 | Payments | Main | M2 | ✅ | Manual verification by the admin (`manual.provider.js`); mock provider for tests only. The real ZAAD/eDahab API is owner-controlled; the webhook answers 501 |
| MA-13 | Auth/order/payment tests | Main | M2 | ✅ | Server suite 197 tests green; also passes on a replica set (`TEST_REPLSET=1`) |
| S1-03..09 | Customer portal | S1 | M2 | 🟨 | All screens built; tsc/jest/Android export green; needs a full phone run |
| S2-03 | Profile & addresses | S2 | M2 | ✅ | `profile.routes.js`; 10-address limit; `tests/profile` |
| S2-04/05/06 | Admin menu, uploads, restaurant | S2 | M2 | ✅ | `routes/admin/menu`, `upload`, `restaurant`; `tests/admin` |
| S3-04/05 | Dashboard + customer queries | S3 | M2 | ✅ | `dashboard.queries.js`, `customer.queries.js` (+ `customerStatsForRestaurant`) |
| S2-07/08/09 | Admin dashboard, customers, profile routes | S2 | M3 | ✅ | `routes/admin/dashboard`, `customers`, `profile`; `tests/admin` |
| S4-02..08 | Admin portal | S4 | M3 | 🟨 | All screens built; tsc/jest/Android export green; needs a full phone run |
| S1-10, S2-10, S3-08/09 | Module tests | S1/S2/S3 | M3 | ✅ | Mobile 140 tests; catalog/admin/query suites in server |
| S4-09/10/11 | E2E, security, regression | S4 | M4 | 🟨 | E2E (T-E2E-01…04) and security suites done; manual device scripts (S4-11) not written yet |
| MA-11/12 | Integration, final report | Main | M4–M5 | 🟦 | Integrated and tested on the PC; final report not started |
| CM-01 | Postman collection (course M1) | Main | Course M1 | ✅ | `server/postman/`; 11/11 checked against the local server, and 11/11 against Atlas on 2026-12-08 |
| CM-02 | Pitch deck + script + Q&A (course M1) | Main | Course M1 | ✅ | `docs/milestones/`; the third-party API is SifaloPay; add its name to the pitch |
| CM-03 | Third-party API through our server (course M3) | Main | Course M3 | 🟦 | SifaloPay built (PAYMENT_INTEGRATION_GUIDE §0); still to test with real staging keys |

### What is left, by deadline

- **Before 9 Dec (owner and team):**
  - ~~Create the Atlas cluster and set `MONGODB_URI`~~ Done 2026-12-08: free cluster `sodalbo` (AWS Frankfurt), user `sodalbo-app` (read/write), this PC's IP allowed; seeded; server logs "transactions on"; Postman 11/11. `.env` uses the standard `mongodb://` form because Node on this PC cannot resolve `mongodb+srv` through the router's DNS. Add the IP of any other machine that runs the server (Atlas → Network Access).
  - Create the GitHub repo, invite members, and get one commit from each member's own account.
  - Name the third-party API (SifaloPay) in the pitch.
  - Rehearse on a phone with a 5-minute timer; each member studies the question bank.
- **Before 23 Dec:**
  - Run every customer and admin screen on real Android phones.
  - Write and run the manual device test scripts (S4-11).
  - Decide open questions 4–6.
- **Before 30 Dec:**
  - Test SifaloPay (CM-03) with staging keys in `server/.env`.
  - Final README and demo on a phone.
- **Owner, for a real launch:**
  - ZAAD/eDahab API and credentials.
  - Reset-code channel (open question 1).
  - Real photos and merchant numbers, hosting and an APK.
  - Re-export the Figma screens and demo video.

## Decision log

| Date | ID | Decision | Approved by |
|---|---|---|---|
| 2026-12-06 | D-01…D-16 | Proposed in PROJECT_MASTER §5 | Pending owner |
| 2026-12-08 | D-10, D-11, D-12, D-15 | Defaults approved: console notifier in dev (owner picks SMS or email for production); restaurants and admins created by script; admins see only their restaurant's customers; orange text #B84E14, buttons keep #F47B35 | Owner |
| 2026-12-08 | D-17 | Course rubric (BSE 6415) requires NativeWind and MongoDB Atlas: NativeWind 4.2.7 + Tailwind 3 added; tokens mirrored in `tailwind.config.js`; font classes named `font-poppins-*` (Tailwind weight classes break Poppins on Android). Welcome, Login, Button, TextLink and Banner styled with `className`. Atlas needs only `MONGODB_URI` | Main Agent (course requirement) |
| 2026-12-08 | D-18 | Admin routes renamed so no URL is shared with the customer portal: Orders tab `/order-queue`, profile `/account`. All in-app links are group-qualified | Main Agent |
| 2026-12-08 | D-19 | Screen agents' deviations accepted for now (24-hour times, no clipboard or time-picker packages, ready-time choices 15/20/30/45/60 + usual prep, OfferBanner white-on-orange per design). `expo-clipboard` and a date-time picker are owner decisions | Main Agent |
| 2026-12-08 | D-20 | App renamed from the working name Qado to **SoDalbo** everywhere: app name and logo, package names, Expo slug and scheme (`sodalbo`), database `sodalbo`, demo logins `@sodalbo.test`, order numbers `SD-YYMMDD-NNNN`, storage keys, docs and Postman files. The project folder keeps its name; design PNGs, the demo video and the team-split PDF still show the old name inside | Owner |
| 2026-12-08 | D-21 | Launch city is **Borama** (Awdal region), not Hargeisa: the team and its first users are there. Defaults (`city: 'Borama'` in User, Restaurant and the order address schema), app text, the address-form district list (`BORAMA_DISTRICTS`), seed data, tests, docs and the pitch deck changed. The app still targets all of Somaliland. The Figma screens and the demo video still show Hargeisa | Owner |

## Change log

| Date | Change | Docs updated |
|---|---|---|
| 2026-12-06 | Initial plan and documentation | All |
| 2026-12-08 | Build started: server foundation + auth, mobile scaffold | DEVELOPMENT_PROGRESS, INTEGRATION_GUIDE §7, PROJECT_MASTER |
| 2026-12-08 | Orders, payments, catalog, admin API, E2E tests; customer and admin portals; NativeWind; Postman collection; Milestone 1 playbook, pitch and Q&A | API_DOCUMENTATION, DATABASE_SCHEMA, TESTING_REPORT, docs/milestones/ |
| 2026-12-08 | Launch city changed to Borama (D-21); task tracker and milestone tables brought up to date; course milestone table and "What is left" list added | DEVELOPMENT_PROGRESS, API_DOCUMENTATION, DATABASE_SCHEMA, PROJECT_MASTER, UI_UX_GUIDE, milestone docs, README |
| 2026-12-16 | Frontend and backend integration check: one server-address setting, sessions survive connection and server errors, clear answer when the database is down, rate limits per account | API_DOCUMENTATION, SYSTEM_ARCHITECTURE, INTEGRATION_GUIDE, DEPLOYMENT, Milestone 1 playbook |
| 2026-12-18 | Ready for hosting: `mobile/eas.json`, photos kept in MongoDB, live and staging servers leave each other's payments alone | server/DEPLOYMENT |
| 2026-12-18 | Milestone 3 playbook: preparation plan, 5-minute demo script, setup, question bank, backup plans | docs/milestones/MILESTONE_3_PLAYBOOK, README |
| 2026-12-18 | The cart holds dishes from several restaurants; each restaurant is checked out and paid as its own order. "Start a new cart?" removed | PROJECT_MASTER, UI_UX_GUIDE, SYSTEM_ARCHITECTURE |
| 2026-12-18 | Changing a password signs out every other device at once (their login and renewal tokens stop working); the current device stays logged in | API_DOCUMENTATION |
| 2026-12-18 | Notifications (bell, list, phone alerts) for order and payment changes. Speed: faster password checks, fewer database trips, compressed answers, cached restaurant names; the app loads the next screen on tap and checks the saved login while fonts load | NOTIFICATIONS, API_DOCUMENTATION |
| 2026-12-17 | In-app ZAAD and eDahab payments through SifaloPay, off until `PAYMENT_PROVIDER=sifalopay`; manual references stay the default | PAYMENT_INTEGRATION_GUIDE §0, API_DOCUMENTATION, SYSTEM_ARCHITECTURE |
| 2026-12-22 | Dashboard no longer repeats requests in a loop when the server is down; the server finds the Atlas address through public DNS when the router cannot, and explains start-up errors; the online host was removed | DEPLOYMENT, NEXT_STEPS |
| 2026-12-22 | Customer Home merged into Explore; cart dishes can be ticked, and only ticked ones are ordered while the rest stay | UI_UX_GUIDE, PROJECT_MASTER, SYSTEM_ARCHITECTURE |

## Open questions for the owner

1. **D-10 follow-up** Which production channel for reset codes: SMS gateway or email? (Development uses the console.)
2. ~~App name~~ Decided 2026-12-08: **SoDalbo** (was the working name Qado).
3. ~~Third-party API for the course~~ Chosen 2026-12-17: SifaloPay, for ZAAD and eDahab payments.
4. Install `expo-clipboard` (copy merchant number / reference) and a time picker for opening hours?
5. ~~Changing a password~~ Decided 2026-12-18: it signs out every other device. The device that made the change gets new tokens and stays logged in.
6. ~~Login rate limits~~ Changed 2026-12-16: counted per account (S-3).
