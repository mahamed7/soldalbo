# Screen Acceptance Checklist

This checklist covers every product route in `app/`. A screen is accepted only after its render, interactions, API behavior, validation, persistence, states, and role-level workflow have all been exercised. Source presence, lint, component tests, and a bundle export alone do not qualify as acceptance.

## Acceptance gates

- [ ] Screen renders at small and large mobile sizes and respects safe areas/text scaling.
- [ ] Every enabled control performs its intended action; disabled controls expose disabled state.
- [ ] Loading, success, empty and error states are understandable and recoverable.
- [ ] Required requests reach the expected endpoint; backend validation and authorization failures are shown correctly.
- [ ] Create/update/delete operations can be read back after app restart; user/restaurant data stays scoped.
- [ ] The screen works as part of the applicable customer/admin journey, including changes visible to the other authorized role.

## Build and acceptance order

Work through these phases in order. A phase is only accepted when its required route rows below have evidence for all six gates above. Route source code or backend tests alone do not complete a phase.

1. **Entry, identity, and browsing** — app restore, welcome, customer register/login, admin login and role guards; home/explore search, filters, restaurant/menu detail. Confirm both roles see only the information they are allowed to access.
2. **Customer purchase** — cart persistence and restaurant switching; address create/select; pickup and delivery checkout; enabled payment selection; order creation, idempotent retry, confirmation and manual payment instructions. Confirm the saved order appears after a fresh fetch.
3. **Order lifecycle** — customer tracking, reference submission/resubmission, cancellation and rating rules; admin queue, acceptance/rejection, valid status transitions, payment review and cash receipt. Confirm each admin action appears in the customer's order.
4. **Customer account** — profile/password changes, address edit/default/delete, logout, session restore and protected routes. Confirm persisted values after reload/sign-in.
5. **Restaurant operations** — dashboard, menu and category CRUD, availability, image upload errors, hours/fulfillment/fees/payment methods, customer search/details and admin account. Confirm restaurant scoping and persisted settings.
6. **Release readiness** — small/large Android layout, keyboard/safe areas, slow/offline recovery, accessibility, final lint/typecheck/tests/build, production configuration and device acceptance evidence.

**Current starting point:** phase 1 has partial web-preview evidence; phases 2–5 have source and backend-test coverage but lack complete UI-to-database role-journey evidence. Phase 6 has no attached Android device. Third-party API selection remains deferred by the owner; automatic wallet verification and production password-reset delivery require provider decisions and credentials.

## Integration run, 16 December 2026

The web version of the app was run against the real server and a real MongoDB, and the stored records were read directly from the database. This replaces "pending" in the tables below for the steps listed here.

| Area | Checked in the app and in the database |
|---|---|
| Sign-in | Register, login, wrong password, duplicate phone, customer refused in the admin portal, reset code, password change, logout, disabled account |
| Session | Silent renewal after expiry; lost connection during renewal keeps the user signed in; logout ends the session on the server |
| Ordering | Search, cart, checkout, double tap creates one order, lost answer and retry creates one order, server error shown |
| Payment | Reference sent, rejected, sent again, confirmed, refunded; cash |
| Order progress | Accept, prepare, deliver, complete, reject, cancel; the customer sees each change; rating |
| Restaurant | Dish add with photo, edit, delete; category order; profile, delivery and payment settings; accepting orders |
| Addresses | Add, edit, default, delete |
| Permissions | Other customer, other restaurant, wrong role, no token and forged token are all refused |
| Failures | Database stopped and server stopped while the app was open; recovery; data kept after a restart |

Still open: every native-only check on a real phone or emulator (saved login after closing the app, photo picker, keyboard, back button, calls).

## Application entry and auth

| Route | Acceptance actions and checks | Current evidence / status |
|---|---|---|
| `app/index.tsx` | Restore SecureStore session; route signed-out, customer and admin users to the correct portal; handle offline restore. | Route source exists. Full auth-restore device test pending. |
| `app/(auth)/welcome.tsx` | Navigate to customer login/register and admin login; verify content/layout at mobile sizes. | Rendered in browser preview; Log in navigation to `login` observed. Other links/device layout pending. |
| `app/(auth)/login.tsx` | Submit valid/invalid credentials; field/server errors; loading; role mismatch; refresh-token restore; forgot-password navigation. | Valid seeded customer login succeeded against the isolated acceptance API and reached Home. Invalid credentials, role mismatch and session restore still need UI checks. |
| `app/(auth)/register.tsx` | Required fields, phone/email/password validation, duplicate phone, successful API registration and persisted session. | Source and backend tests exist; UI-to-DB acceptance pending. |
| `app/(auth)/admin-login.tsx` | Admin auth only; reject customer credentials; route to dashboard; error/loading states. | Source and server auth tests exist; UI submission pending. |
| `app/(auth)/forgot-password.tsx` | Generic response for known/unknown identifiers, validation, resend and loading/error states. | API reports a global delivery mode; dev clearly points to server logs, production with no notifier shows unavailable and does not create unusable reset codes. Real SMS/email provider remains deferred. UI run pending. |
| `app/(auth)/reset-password.tsx` | Code entry, expiry/attempt limits, password validation, success login and error states. | Source and backend auth tests exist; dev flow uses server log code. Real SMS/email provider remains deferred; UI/API run pending. |

## Customer screens

| Route | Acceptance actions and checks | Current evidence / status |
|---|---|---|
| `app/(customer)/(tabs)/home.tsx` | Greeting, featured restaurants, search, cuisines, popular meals/offers; loading/empty/error/retry; links to detail screens. | Home rendered after live customer login and populated from the isolated API/database seed. Search, links, and failure states remain unverified. |
| `app/(customer)/(tabs)/explore.tsx` | Debounced search, cuisine/fulfillment filters, pagination/refresh, restaurant results and no-results/error states. | Explore rendered with six restaurants from the isolated seed. Cuisine/fulfillment queries returned 200 for observed combinations; search, pagination, refresh and no-results/error states remain unverified. |
| `app/(customer)/restaurant/[id].tsx` | Restaurant info, menu categories, category selection, unavailable/closed behavior, add-to-cart and cart navigation. | Screen/API hooks exist; no UI-to-DB workflow run yet. |
| `app/(customer)/food/[id].tsx` | Load item, quantity/instructions, availability rules, add-to-cart and restaurant navigation. | Screen/API hooks exist; no UI interaction run yet. |
| `app/(customer)/cart.tsx` | Quantity, remove/undo, restaurant-switch confirmation, note, minimum order/unavailable lines, retry/empty states. | Cart persistence/logic tests pass; screen actions not fully exercised. |
| `app/(customer)/checkout.tsx` | Contact edit, pickup/delivery, address selection/add, enabled payment methods, validation, idempotent order creation, cart clear only after success. | Pending request and key now persist per customer before submission; after uncertain network/server response the app retries the exact payload and preserves a changed cart. Store/fingerprint tests pass; UI-to-DB flow pending. |
| `app/(customer)/order/confirmation/[id].tsx` | Load placed order; display accurate manual payment instructions; submit/skip reference; track/home navigation. | PaymentPanel component tests cover exact wallet total/merchant number, cash instructions, and reference submission; confirmation navigation and UI-to-database flow remain pending. |
| `app/(customer)/order/[id].tsx` | Polling/timeline, payment status/reference, rejected-reference resubmit, cancel only while pending, rating only after completion, call action errors. | An order-detail request returned 200 against the isolated seed. PaymentPanel tests cover rejected-reference retry; customer order-hook tests verify cancellation, payment-reference, and rating responses update the tracked order cache. Rendered screen interactions and cross-role UI flow remain unverified. Call-launch failure now shows a toast and the number is selectable. |
| `app/(customer)/(tabs)/orders.tsx` | Active/past tabs, refresh, order details navigation, loading/error/empty states. | Active list and seeded order detail requests returned 200. Tab/refresh/error interactions remain unverified. |
| `app/(customer)/(tabs)/profile.tsx` | Show current user; navigate edit/address/orders/password; confirm logout and protected-route behavior. | Source exists; full navigation/auth run pending. |
| `app/(customer)/profile/edit.tsx` | Validate and persist profile edits; cancel/back; reload to confirm values. | Successful profile response now updates AuthContext directly; UI persistence check pending. |
| `app/(customer)/profile/password.tsx` | Validate current/new password; submit and handle server errors/session behavior. | API and screen exist; UI submission pending. |
| `app/(customer)/profile/addresses.tsx` | List, set default, edit, delete with confirmation, add; max-address and empty/error states. | Address-list request returned 200 for the isolated test customer; add/edit/default/delete UI persistence remains pending. |
| `app/(customer)/profile/address-form.tsx` | Validate Borama address fields, label/district selection, default switch; create/edit/delete and checkout return path. | API and screen exist; full UI persistence check pending. |

## Restaurant-admin screens

| Route | Acceptance actions and checks | Current evidence / status |
|---|---|---|
| `app/(admin)/(tabs)/dashboard.tsx` | Dashboard totals/chart/recent orders, refresh, accepting toggle, quick navigation; errors/empty values. | Backend dashboard tests pass; UI acceptance pending. |
| `app/(admin)/(tabs)/order-queue.tsx` | Search/filter/status counts, refresh/poll, accept/reject dialogs and order details navigation. | Backend and action-component tests pass; full UI workflow pending. |
| `app/(admin)/orders/[id].tsx` | Order/customer/payment details; valid state transitions; reject/cancel reasons; payment-gated completion; links. | Backend E2E/state tests pass; admin order-hook tests verify accept/status responses update detail cache and invalidate orders, payments, dashboard, and customer data. Call-launch failure now shows a toast and ready copy no longer claims an external customer notification. Rendered action and cross-role UI workflow pending. |
| `app/(admin)/(tabs)/menu.tsx` | Search/category filters, availability toggle persistence, empty/error/retry, create/edit/category navigation. | Backend menu tests pass; UI acceptance pending. |
| `app/(admin)/menu/new.tsx` | Create item; validate price/category; image picker/upload errors; save and read back. | Backend upload/menu tests pass; UI persistence pending. |
| `app/(admin)/menu/[id].tsx` | Edit item fields/image/availability; dirty-state save; delete confirmation and resulting list. | Backend menu tests pass; UI persistence pending. |
| `app/(admin)/menu/categories.tsx` | Add, rename, reorder, delete; prevent deleting categories with items; reload order. | Backend menu tests pass; UI acceptance pending. |
| `app/(admin)/(tabs)/payments/index.tsx` | Method/status filters, refresh, payment details navigation, empty/error states. | Backend payment tests pass; UI acceptance pending. |
| `app/(admin)/payments/[id].tsx` | Verify reference manually, reject/resubmit path, cash receipt, refund eligibility and history. | Backend payment tests pass; confirmation dialog accurately says paid status appears in the customer's order tracker. UI workflow pending. |
| `app/(admin)/restaurant.tsx` | Persist restaurant profile, hours, availability, fulfillment, fees and payment methods; reload values and show validation. | Successful settings responses now update the cached restaurant and AuthContext summary directly; UI persistence pending. |
| `app/(admin)/customers/index.tsx` | Search/paginate customer records for this restaurant only; empty/error states and details link. | Backend scoping/customer tests pass; UI acceptance pending. |
| `app/(admin)/customers/[id].tsx` | View scoped customer stats/order history; links to orders and call failure handling. | Backend scoping tests pass; call-launch failure now shows a toast. UI acceptance pending. |
| `app/(admin)/account.tsx` | Update profile/password; validate errors; confirm logout and role guard. | Successful profile response now updates AuthContext directly; UI acceptance pending. |
| `app/(admin)/(tabs)/more.tsx` | Navigate restaurant, customers, payments, account; confirm logout. | Source exists; navigation/logout acceptance pending. |

## Development-only screen

| Route | Acceptance actions and checks | Current evidence / status |
|---|---|---|
| `app/dev/components.tsx` | Verify gallery controls are interactive examples or explicitly disabled; demo copy must not imply a real payment/order occurred. | No-op enabled demo handlers replaced; validation by lint/typecheck and route smoke pending. |

## Integration workflow evidence

- Server Jest: 18 suites, 197 tests passed after delivery-mode changes; includes auth, validation, persistence, role/tenant isolation, orders/payments and cross-role API workflows.
- Mobile Jest: 20 suites / 158 tests pass, including customer and admin order mutation cache tests. `npx tsc --noEmit` passes. `npx expo lint` passes with 12 warnings (0 errors); warnings are existing React Hook Form/compiler, import, and test-style notices.
- Android: `npx expo export --platform android` completed and wrote the static bundle to `dist/`. Hermes execution required an elevated build run because the sandbox denied the compiler executable. No Android emulator/device is attached (`adb` unavailable), so physical screen rendering and interaction acceptance remains open.
- Live API: A safe request for an unknown `.test` email returned `deliveryMode: development-log`; this mode is global and does not reveal whether the identifier exists. The API server was restarted to load the latest handler. No persistent account data was changed.
- Isolated UI acceptance: Started a temporary MongoMemoryServer database named `qado_acceptance`, seeded it with the repository's fictional development data (6 restaurants, 55 menu items, 8 customers, 6 admins, 58 orders), and served it on a separate API port. The seeded customer logged in through the web UI. Home catalog, Explore filters, active order list, seeded order details and saved-address requests returned HTTP 200. This did not touch the configured local database. No new order or payment was created; further browser input was interrupted by user activity.
- Browser preview: Welcome, Login, Home and Explore rendered. Fixed web startup failures from forced NativeWind color-scheme mode and native-only SecureStore usage. The web token store now keeps tokens in page memory and intentionally loses the session on reload. Customer login succeeded against the isolated seed. Search, customer order mutations, admin login/workflows, form errors, and cross-role update visibility remain unverified.
- Order payment UI: `PaymentPanel.test.tsx` verifies pending ZAAD instructions use the order total and API-provided merchant number, rejected references can be resubmitted, cash does not show a wallet form, and valid reference/phone values are sent normalized. The backend customer/admin E2E workflow covers real persistence and cross-role state changes; connecting those API assertions to the rendered mobile screens on device remains pending.
- Order lifecycle cache: customer hook tests verify successful cancellation, payment-reference submission and rating replace the cached order and invalidate order lists. Admin hook tests verify acceptance/status responses replace the cached order and invalidate order, payment, dashboard and customer queries. These tests exercise frontend mutation handling; endpoint persistence is covered separately by the four passing server E2E workflows.

## Completion rule

Do not mark a route complete until all six acceptance gates at the top are checked and evidence (test name, command or device run) is recorded in that row. Full UI-to-API-to-database and customer/admin visibility remains the acceptance bar for persistent workflows.
