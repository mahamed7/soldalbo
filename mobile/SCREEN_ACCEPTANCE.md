# Screen Acceptance Checklist

This checklist covers every product route in `app/`. A screen is accepted only after its render, interactions, API behavior, validation, persistence, states, and role-level workflow have all been exercised. Source presence, lint, component tests, and a bundle export alone do not qualify as acceptance.

## Acceptance gates

- [ ] Screen renders at small and large mobile sizes and respects safe areas/text scaling.
- [ ] Every enabled control performs its intended action; disabled controls expose disabled state.
- [ ] Loading, success, empty and error states are understandable and recoverable.
- [ ] Required requests reach the expected endpoint; backend validation and authorization failures are shown correctly.
- [ ] Create/update/delete operations can be read back after app restart; user/restaurant data stays scoped.
- [ ] The screen works as part of the applicable customer/admin journey, including changes visible to the other authorized role.

## Application entry and auth

| Route | Acceptance actions and checks | Current evidence / status |
|---|---|---|
| `app/index.tsx` | Restore SecureStore session; route signed-out, customer and admin users to the correct portal; handle offline restore. | Route source exists. Full auth-restore device test pending. |
| `app/(auth)/welcome.tsx` | Navigate to customer login/register and admin login; verify content/layout at mobile sizes. | Rendered in browser preview; Log in navigation to `login` observed. Other links/device layout pending. |
| `app/(auth)/login.tsx` | Submit valid/invalid credentials; field/server errors; loading; role mismatch; refresh-token restore; forgot-password navigation. | Browser render observed. No live login submission in this pass. |
| `app/(auth)/register.tsx` | Required fields, phone/email/password validation, duplicate phone, successful API registration and persisted session. | Source and backend tests exist; UI-to-DB acceptance pending. |
| `app/(auth)/admin-login.tsx` | Admin auth only; reject customer credentials; route to dashboard; error/loading states. | Source and server auth tests exist; UI submission pending. |
| `app/(auth)/forgot-password.tsx` | Generic response for known/unknown identifiers, validation, resend and loading/error states. | Source exists; notifier delivery is console-only; UI/API acceptance pending. |
| `app/(auth)/reset-password.tsx` | Code entry, expiry/attempt limits, password validation, success login and error states. | Source and backend auth tests exist; UI/API acceptance pending. |

## Customer screens

| Route | Acceptance actions and checks | Current evidence / status |
|---|---|---|
| `app/(customer)/(tabs)/home.tsx` | Greeting, featured restaurants, search, cuisines, popular meals/offers; loading/empty/error/retry; links to detail screens. | Screen/API hooks exist; no full UI/API run yet. |
| `app/(customer)/(tabs)/explore.tsx` | Debounced search, cuisine/fulfillment filters, pagination/refresh, restaurant results and no-results/error states. | Screen/API hooks exist; no interaction/API run yet. |
| `app/(customer)/restaurant/[id].tsx` | Restaurant info, menu categories, category selection, unavailable/closed behavior, add-to-cart and cart navigation. | Screen/API hooks exist; no UI-to-DB workflow run yet. |
| `app/(customer)/food/[id].tsx` | Load item, quantity/instructions, availability rules, add-to-cart and restaurant navigation. | Screen/API hooks exist; no UI interaction run yet. |
| `app/(customer)/cart.tsx` | Quantity, remove/undo, restaurant-switch confirmation, note, minimum order/unavailable lines, retry/empty states. | Cart persistence/logic tests pass; screen actions not fully exercised. |
| `app/(customer)/checkout.tsx` | Contact edit, pickup/delivery, address selection/add, enabled payment methods, validation, idempotent order creation, cart clear only after success. | Backend order/payment E2E passes; UI-to-DB flow pending. |
| `app/(customer)/order/confirmation/[id].tsx` | Load placed order; display accurate manual payment instructions; submit/skip reference; track/home navigation. | Screen/API hooks exist; no full UI flow run. |
| `app/(customer)/order/[id].tsx` | Polling/timeline, payment status/reference, rejected-reference resubmit, cancel only while pending, rating only after completion, call action errors. | Backend state/payment tests pass; UI cross-role run pending. |
| `app/(customer)/(tabs)/orders.tsx` | Active/past tabs, refresh, order details navigation, loading/error/empty states. | Screen/API hooks exist; screen-level acceptance pending. |
| `app/(customer)/(tabs)/profile.tsx` | Show current user; navigate edit/address/orders/password; confirm logout and protected-route behavior. | Source exists; full navigation/auth run pending. |
| `app/(customer)/profile/edit.tsx` | Validate and persist profile edits; cancel/back; reload to confirm values. | API and screen exist; UI persistence check pending. |
| `app/(customer)/profile/password.tsx` | Validate current/new password; submit and handle server errors/session behavior. | API and screen exist; UI submission pending. |
| `app/(customer)/profile/addresses.tsx` | List, set default, edit, delete with confirmation, add; max-address and empty/error states. | Backend address tests pass; full UI persistence check pending. |
| `app/(customer)/profile/address-form.tsx` | Validate Borama address fields, label/district selection, default switch; create/edit/delete and checkout return path. | API and screen exist; full UI persistence check pending. |

## Restaurant-admin screens

| Route | Acceptance actions and checks | Current evidence / status |
|---|---|---|
| `app/(admin)/(tabs)/dashboard.tsx` | Dashboard totals/chart/recent orders, refresh, accepting toggle, quick navigation; errors/empty values. | Backend dashboard tests pass; UI acceptance pending. |
| `app/(admin)/(tabs)/order-queue.tsx` | Search/filter/status counts, refresh/poll, accept/reject dialogs and order details navigation. | Backend and action-component tests pass; full UI workflow pending. |
| `app/(admin)/orders/[id].tsx` | Order/customer/payment details; valid state transitions; reject/cancel reasons; payment-gated completion; links. | Backend E2E/state tests pass; cross-role UI workflow pending. |
| `app/(admin)/(tabs)/menu.tsx` | Search/category filters, availability toggle persistence, empty/error/retry, create/edit/category navigation. | Backend menu tests pass; UI acceptance pending. |
| `app/(admin)/menu/new.tsx` | Create item; validate price/category; image picker/upload errors; save and read back. | Backend upload/menu tests pass; UI persistence pending. |
| `app/(admin)/menu/[id].tsx` | Edit item fields/image/availability; dirty-state save; delete confirmation and resulting list. | Backend menu tests pass; UI persistence pending. |
| `app/(admin)/menu/categories.tsx` | Add, rename, reorder, delete; prevent deleting categories with items; reload order. | Backend menu tests pass; UI acceptance pending. |
| `app/(admin)/(tabs)/payments/index.tsx` | Method/status filters, refresh, payment details navigation, empty/error states. | Backend payment tests pass; UI acceptance pending. |
| `app/(admin)/payments/[id].tsx` | Verify reference manually, reject/resubmit path, cash receipt, refund eligibility and history. | Backend payment tests pass; UI workflow pending. |
| `app/(admin)/restaurant.tsx` | Persist restaurant profile, hours, availability, fulfillment, fees and payment methods; reload values and show validation. | Backend restaurant tests pass; UI persistence pending. |
| `app/(admin)/customers/index.tsx` | Search/paginate customer records for this restaurant only; empty/error states and details link. | Backend scoping/customer tests pass; UI acceptance pending. |
| `app/(admin)/customers/[id].tsx` | View scoped customer stats/order history; links to orders and call failure handling. | Backend scoping tests pass; UI acceptance pending. |
| `app/(admin)/account.tsx` | Update profile/password; validate errors; confirm logout and role guard. | API/screen source exists; UI acceptance pending. |
| `app/(admin)/(tabs)/more.tsx` | Navigate restaurant, customers, payments, account; confirm logout. | Source exists; navigation/logout acceptance pending. |

## Development-only screen

| Route | Acceptance actions and checks | Current evidence / status |
|---|---|---|
| `app/dev/components.tsx` | Verify gallery controls are interactive examples or explicitly disabled; demo copy must not imply a real payment/order occurred. | No-op enabled demo handlers replaced; validation by lint/typecheck and route smoke pending. |

## Integration workflow evidence

- Server Jest: 18 suites, 197 tests passed in the prior server regression run; includes auth, validation, persistence, role/tenant isolation, orders/payments and cross-role API workflows.
- Mobile Jest: 16 suites, 144 tests passed after adding web/native token-store coverage. `npx tsc --noEmit` passes. `npm run lint` passes with 12 warnings (0 errors); warnings are existing React Hook Form/compiler, import, and test-style notices.
- Android: `npx expo export --platform android` completed and wrote the static bundle to `dist/`. Hermes execution required an elevated build run because the sandbox denied the compiler executable. No Android emulator/device is attached (`adb` unavailable), so physical screen rendering and interaction acceptance remains open.
- Browser preview: Welcome rendered and Log in navigation reached the login screen. Fixed web startup failures from forced NativeWind color-scheme mode and native-only SecureStore usage. The web token store now keeps tokens in page memory and intentionally loses the session on reload. A login-submit UI check could not be completed because Windows automation mapped the button outside the captured window; no login or account request was submitted. Form validation, auth results, data changes and all customer/admin journeys remain unverified.

## Completion rule

Do not mark a route complete until all six acceptance gates at the top are checked and evidence (test name, command or device run) is recorded in that row. Full UI-to-API-to-database and customer/admin visibility remains the acceptance bar for persistent workflows.
