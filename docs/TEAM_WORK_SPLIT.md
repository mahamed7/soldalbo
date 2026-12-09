# SoDalbo — 5-Person Team Work Split

Dec 6, 2026 · Online version (kept in sync manually): https://claude.ai/artifact/HuahfSV5hDYuy5CP2jQTNo

## Purpose

Five team members deliver the full SoDalbo restaurant app in 3 weeks (days 1–21), with the same goal and scope as the original plan. Each member owns one area, so every task has one named person responsible. Task IDs (MA-, S1- … S4-) match `TASK_ASSIGNMENTS.md`, and the existing plan documents are unchanged. To fit 21 days, five tasks moved between members; they are marked "moved".

Replace "Member 1–5" with real names. Each member can use the matching agent prompt in `docs/agent-prompts/` as their own AI assistant. Member 1 uses the Main Agent plan.

## Team at a glance

Each member has 8–11 tasks over 21 days. Members 2 and 5 each design the screens they build. The moved tasks are: mobile app setup to Member 2, sign-in screens to Member 5, dashboard and customers endpoints to Member 4, security tests to Member 3.

| Member | Role | Builds | Extra area | Tasks | Plan role it matches |
| --- | --- | --- | --- | --- | --- |
| Member 1 | Team Lead & Core Backend | Server core, login and security, orders, payments, mobile API client | Reviews, integration, docs, final report lead | 8 (MA-03 … MA-13) | Main Agent |
| Member 2 | Customer App Developer & Designer | Mobile app setup, shared UI components, customer screens | Figma design system + customer screens + customer prototype | 10 (MA-09, S1-01, S1-03 … S1-10) | Subagent 1 |
| Member 3 | Backend API Developer | Catalog, profile, admin menu, uploads, settings, admin profile endpoints | Security tests, API collection | 9 (S2-01 … S2-06, S2-09, S2-10, S4-10) | Subagent 2 |
| Member 4 | Database, Data & Deployment | Models, queries, sample data, admin script, dashboard and customers endpoints | Hosting, Android build, database report chapter | 11 (S3-01 … S3-09, S2-07, S2-08) | Subagent 3 |
| Member 5 | Admin App Developer & QA | Sign-in screens, all admin screens, test setup, end-to-end tests | Figma admin screens + admin prototype, bug tracking | 11 (S1-02, S4-01 … S4-09, S4-11) | Subagent 4 |

## Member 1 — Team Lead & Core Backend

Member 1 owns the parts that every other member depends on or that handle security and money, and approves every merge into the shared code.

**Tasks**

- [ ] MA-03 Server setup: folder structure, configuration, shared constants and helpers, error format — **day 2**
- [ ] MA-04 Request checks: login check, role check, restaurant scoping, input validation, rate limits, upload limits — **day 3**
- [ ] MA-05 Login and accounts: register, customer login, admin login, token refresh, logout, forgot and reset password — **day 5**
- [ ] MA-08 Image storage service used by uploads — **day 5**
- [ ] MA-10 Mobile API client with automatic token refresh, login state, order and payment API functions — **day 7**
- [ ] MA-06 Orders: place order with server-side prices, duplicate-order protection, order status rules, customer and admin order endpoints — **day 10**
- [ ] MA-07 Payments: reference submission, admin confirm and reject, cash confirmation, refunds, payment provider placeholder — **day 11**
- [ ] MA-13 Tests for login, orders and payments — **day 14**

MA-09 (mobile app setup) moved to Member 2, so Member 1 can finish login by day 5.

**Ongoing duties**

- Review every pull request within 4 hours and merge at least twice a day, using the checklist in `INTEGRATION_GUIDE.md`.
- Keep the 10 plan documents in step with the code; approve any change to the API or database.
- Run the daily 15-minute standup and update `DEVELOPMENT_PROGRESS.md` every evening.
- Days 15–17: run both full workflows on a phone and fix integration bugs.
- Days 18–21: lead the final report and the defense rehearsal.

**Skills needed:** Node.js and Express, JWT login, MongoDB transactions, React Native basics, Git.

**Presents at the defense:** system architecture, security design, the order and payment flow.

## Member 2 — Customer App Developer & Designer

Member 2 designs the look of the whole app in Figma and builds the customer side of it, plus the shared buttons, fields and cards that Member 5 reuses.

**Design tasks (days 1–5)**

- [ ] Figma foundations: colours, fonts, spacing, icons, photo style (from `UI_UX_GUIDE.md` §1–4) — **day 2**
- [ ] Figma components with all states: buttons, fields, cards, status badges, dialogs, empty and loading states — **day 3**
- [ ] Figma customer screens C1–C17 at Android size 360×800 — **day 5**
- [ ] Customer clickable prototype: Welcome → Login → Home → Restaurant → Food → Cart → Checkout → Confirmation → Tracking — **day 5**

**Build tasks**

- [ ] MA-09 (moved) Mobile app setup: navigation shell, theme (colours, fonts, spacing), shared constants and types; Member 1 reviews — **day 3**
- [ ] S1-01 Shared UI components library + component gallery screen (buttons and fields first, by day 5) — **day 7**
- [ ] S1-04 Catalog and profile API functions and data hooks — **day 8**
- [ ] S1-03 Cart (one restaurant at a time, saved on the phone) — **day 9**
- [ ] S1-05 Customer components: restaurant card, food card, cart row, order timeline and others — **day 9**
- [ ] S1-06 Bottom navigation, Home, Explore — **day 10**
- [ ] S1-07 Restaurant details, Food details, Cart screen — **day 11**
- [ ] S1-08 Checkout, Order confirmation with payment reference form, Order tracking, Orders tab, rating — **day 13**
- [ ] S1-09 Profile, Edit profile, Change password, Saved addresses — **day 14**
- [ ] S1-10 Tests for buttons, fields, quantity selector and cart — **day 16**

S1-02 (sign-in screens) moved to Member 5, so Member 2 can finish the design and the UI kit in week 1.

**Skills needed:** Figma, React Native with Expo, TypeScript, forms and validation.

**Presents at the defense:** the design system and the full customer ordering demo.

## Member 3 — Backend API Developer

Member 3 builds every server endpoint except login, orders and payments, exactly as written in `API_DOCUMENTATION.md`.

**Tasks**

- [ ] S2-01 Catalog: restaurant list with search and filters, featured restaurants, restaurant details, menu, popular meals, special offers, search — **day 5**
- [ ] S2-02 Response formatting for restaurants and menu items, including the open/closed status — **day 5**
- [ ] S2-03 Customer profile, change password, saved addresses (one default, maximum 10) — **day 8**
- [ ] S2-04 Admin menu items and menu categories — **day 9**
- [ ] S2-05 Admin image upload — **day 9**
- [ ] S2-06 Admin restaurant settings: profile, opening hours, open/closed switch, pickup and delivery, payment methods — **day 11**
- [ ] S2-09 Admin profile — **day 12**
- [ ] S2-10 Tests for all of the above, including "admin A cannot see restaurant B's data" — **day 14**
- [ ] S4-10 (moved) Security tests from `TESTING_REPORT.md` — **day 17**

S2-07 (dashboard) and S2-08 (customers) moved to Member 4, who writes the queries behind them.

**Extra area:** an API request collection (for example in Postman) covering every endpoint, ready by day 18. The team uses it for manual testing and for the API part of the defense.

**Skills needed:** Node.js, Express, Mongoose, input validation, Jest and supertest.

**Presents at the defense:** the API design and a live API walkthrough.

## Member 4 — Database, Data & Deployment

Member 4 builds the database layer first, because everyone else needs it, then takes over hosting and the Android build for the demo.

**Tasks**

- [ ] S3-01 All database models from `DATABASE_SCHEMA.md` with validation and indexes — **day 2** (everyone waits on this)
- [ ] S3-02 Order-number counter — **day 2**
- [ ] S3-03 Catalog queries: restaurant list, featured, popular meals, offers, search, menu — **day 4**
- [ ] S3-06 Sample data: 6 fictional Borama restaurants, menus with USD prices, 15 customers, about 60 past orders — **day 5**
- [ ] S3-04 Dashboard queries: today's numbers, 7-day sales, recent orders — **day 8**
- [ ] S3-05 Customer and payment history queries — **day 9**
- [ ] S2-07 (moved) Admin dashboard endpoint — **day 10**
- [ ] S2-08 (moved) Admin customers list and customer details endpoints — **day 11**
- [ ] S3-07 Script to create a restaurant and its admin account — **day 12**
- [ ] S3-08 Index check script and query speed notes — **day 14**
- [ ] S3-09 Tests for models and queries — **day 14**

**Extra area (days 14–19)**

- [ ] Set up the hosted MongoDB database (for example a MongoDB Atlas free cluster) — **day 14**
- [ ] Host the server for the demo and write the deployment steps — **day 16**
- [ ] Build the Android APK used at the defense — **day 18**
- [ ] Write the database design chapter of the project report — **day 19**

**Skills needed:** MongoDB and Mongoose, aggregation pipelines, Node.js scripts, basic hosting.

**Presents at the defense:** the database design, sample data and deployment.

## Member 5 — Admin App Developer & QA

Member 5 designs and builds the restaurant admin side of the app and owns testing for the whole project.

**Design tasks (days 1–5)**

- [ ] Figma admin screens A1–A13 using Member 2's components — **day 5**
- [ ] Admin clickable prototype: Admin login → Dashboard → Orders → Order details → Accept → Update status → Completed — **day 5**

**Build tasks**

- [ ] S4-01 Shared test setup: in-memory database, sample-record factories, login helpers — **day 3**
- [ ] S1-02 (moved) Sign-in screens: welcome, login, register, forgot and reset password, admin login — **day 7**
- [ ] S4-02 Admin API functions and data hooks — **day 8**
- [ ] S4-03 Admin components: stat cards, sales chart, order card, status update sheet, menu row, image picker, hours editor — **day 9**
- [ ] S4-04 Admin bottom navigation and Dashboard — **day 10**
- [ ] S4-05 Orders list and Order details with accept, reject and status updates — **day 12**
- [ ] S4-06 Menu list, Add/Edit item with image upload, Manage categories — **day 13**
- [ ] S4-07 Payments list and Payment details (confirm, reject, mark refunded) — **day 14**
- [ ] S4-08 Restaurant settings, Customers, Admin profile, More menu — **day 14**

**Testing tasks**

- [ ] S4-09 End-to-end tests of both workflows (customer orders, admin processes) — **day 16**
- [ ] S4-11 Manual test scripts on two Android phones, regression checklist, bug list and test results — **day 19**

S4-10 (security tests) moved to Member 3.

**Skills needed:** Figma, React Native with Expo, TypeScript, Jest and supertest, careful testing habits.

**Presents at the defense:** the admin demo and the testing results.

## File ownership

Only the owner edits a folder; anyone else who needs a change asks the owner, or Member 1 for shared files. Full paths are in `SYSTEM_ARCHITECTURE.md` §2.

| Area | Folders and files | Owner | Reviewer |
| --- | --- | --- | --- |
| Plan documents | `docs/**` | Member 1 | Whole team |
| Server core | `server/src/{app.js, server.js, config, constants, middleware, utils}`, `package.json`, `.env.example` | Member 1 | Member 3 |
| Login, orders, payments | `services/{auth, token, order, orderStateMachine}`, `services/{payment, notify, storage}`, their routes, controllers, validators | Member 1 | Member 3 |
| Catalog, profile, admin endpoints | `routes`, `controllers`, `services`, `validators` for catalog, profile, admin menu / restaurant / profile / upload | Member 3 | Member 1 |
| Dashboard and customers endpoints (moved) | `routes`, `controllers`, `validators` for admin dashboard and admin customers | Member 4 | Member 3 |
| Database | `server/src/models/**`, `server/src/queries/**`, `server/scripts/**` | Member 4 | Member 1 |
| Server tests | `server/tests/<module>` by module owner; `tests/helpers` and workflow tests in `tests/e2e` by Member 5; `tests/e2e/security` by Member 3 | Module owner | Member 1 |
| Mobile setup (moved) | `mobile/app/_layout.tsx`, `app/index.tsx`, portal guard layouts, `src/{theme, constants, types, utils}` | Member 2 | Member 1 |
| Mobile login and API client | `src/api/{client, auth, orders, adminOrders, adminPayments}.ts`, `AuthContext`, `useAuth` | Member 1 | Member 2 |
| Customer app | `components/ui`, `components/customer`, `CartContext`, `api/{catalog, profile}.ts`, `hooks/customer`, `app/(customer)` | Member 2 | Member 5 |
| Sign-in screens (moved) | `app/(auth)/*` screens | Member 5 | Member 2 |
| Admin app | `components/admin`, `api/admin.ts`, `hooks/admin`, `app/(admin)` | Member 5 | Member 2 |
| Figma file | Foundations, components, customer pages | Member 2 | Member 5 |
| Figma file | Admin pages, admin prototype | Member 5 | Member 2 |
| Deployment | Hosting setup, deployment guide, APK build | Member 4 | Member 1 |

## Schedule

![21-day schedule: 5 members, feature freeze after day 14](team-schedule.png)

| Member | Days 1–3 Setup | Days 4–7 Foundation | Days 8–11 Core build | Days 12–14 Finish build | Days 15–17 Test + fix | Days 18–21 Deliver |
| --- | --- | --- | --- | --- | --- | --- |
| Member 1 (Team lead) | Server core, middleware | Login API, API client | Orders API, payments API | Core tests, reviews | E2E checks, bug fixing | Report, rehearsal |
| Member 2 (Customer app) | Figma system, app setup | Figma done, UI kit | Home, search, menu, cart | Checkout, tracking | UI tests, device tests | Polish, demo script |
| Member 3 (Backend API) | Catalog API, formatting | Profile API, addresses | Menu, upload, settings API | Admin API, API tests | Security test suite | API demo, bug fixing |
| Member 4 (Database) | Models, counter | Queries, sample data | Dashboard + customer API | Admin script, data tests | Hosting, deploy steps | APK build, DB chapter |
| Member 5 (Admin + QA) | Figma admin, test setup | Prototype, sign-in UI | Admin parts, dashboard | Orders, menu, payments | E2E tests, bug list | Regression, test report |

Member 4's database models (day 2) and Member 5's test setup (day 3) come first, because every other task builds on them. Day numbers are calendar days; each member plans their day off inside a block.

| Check | Day | Done when |
| --- | --- | --- |
| Milestone 1 | 7 | Server runs with login; database and sample data loaded; UI kit and sign-in screens work; Figma design and both prototypes complete; catalog API live |
| Milestone 2 (feature freeze) | 14 | Customer and admin workflows run end to end on a phone; every endpoint and screen exists |
| Milestone 3 (delivery) | 21 | All tests pass; server hosted; APK built; report, demo script and rehearsal done |

## Working together

The team shares one GitHub repository, and work reaches the `main` branch only through a reviewed pull request.

1. **Branches:** `main` is always demo-ready; `develop` collects finished work; each task gets `feature/<task-id>-<short-name>`, for example `feature/S2-01-catalog`.
2. **Pull requests:** one small task per pull request. The description uses the handoff report template from `INTEGRATION_GUIDE.md` §3 and pastes the test output.
3. **Reviews:** the reviewer in the ownership table checks it within 4 hours; Member 1 approves and merges into `develop` at least twice a day.
4. **Definition of done:** the code follows the API and database documents, has its tests, the tests pass, all screen states exist (loading, empty, error, success), and it is merged into `develop`.
5. **Changing the API or database:** ask Member 1 first; Member 1 updates the document the same day, then the change is coded.
6. **Daily standup:** 15 minutes at the same time every day. Each person says what they finished, what is next and what blocks them. A blocker is solved the same day.
7. **Milestone checks:** a 30-minute check at the end of day 7 and day 14 against the milestones under the schedule.
8. **Waiting on someone else:** build against the API document using sample data in your own folder; never invent an endpoint.
9. **Feature freeze on day 14:** after it, only bug fixes, tests, documents and demo preparation.
10. **Secrets:** nobody commits `.env` files, passwords or payment keys. Real payment credentials stay with the project owner.

## Risks and priority order

Three weeks for the full scope is tight. It works only if all five members build in parallel from day 1, use their AI assistant prompts, and raise blockers the same day. Members 2 and 5 carry both design and screens, and Member 1 reviews everything, so these three are the main risks.

If the team is behind on day 10, build in this order so the defense demo always works. Lower items stay in scope; they are built last, not dropped.

1. Both demo workflows: customer login, browse, cart, checkout, payment reference, tracking; admin login, orders, accept, status updates, confirm payment, complete.
2. Menu management and restaurant settings.
3. Dashboard chart, customers list, payment history.
4. Profile editing, saved addresses, rating, refunds.
5. Visual polish beyond the documented screen states.

## Points to review

- [ ] Put a real name on each member, matching each person's strengths: backend, mobile, design, database, testing.
- [ ] Confirm all five members can work on the project full-time for the 21 days.
- [ ] Confirm the five moved tasks: MA-09 to Member 2, S1-02 to Member 5, S2-07 and S2-08 to Member 4, S4-10 to Member 3.
- [ ] Decide whether you are Member 1. The plan assumes the team lead also controls GitHub.
- [ ] Decide the four open plan decisions before day 1: password reset delivery (D-10), creating restaurants by script (D-11), admins see only their own customers (D-12), button contrast (D-15).
