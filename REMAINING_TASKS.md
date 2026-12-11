# Remaining Tasks

**Updated:** 2026-12-11 after source audit and baseline verification.

## Complete

| Requirement | Status | Result |
|---|---|---|
| Backend auth/catalog/profile/orders/payments/admin endpoints | COMPLETE | Implemented; server tests pass. |
| MongoDB models/queries | COMPLETE | Eight models; local DB connected; tests pass. |
| Manual ZAAD/eDahab and cash workflow | COMPLETE | Implemented; automatic verification is not implied. |
| Mobile typecheck/tests | COMPLETE | tsc passed; 15 suites / 140 tests passed. |
| Mobile lint | COMPLETE | 0 errors, 12 warnings. |
| Server lint/tests | COMPLETE | lint passed; 18 suites / 197 tests passed. |
| Android static export | COMPLETE | Succeeded after elevated rerun. |
| API health | COMPLETE | HTTP 200, DB up. |

## Open and deferred

| Item | Status | Dependencies / next action / completion |
|---|---|---|
| Customer device workflow | NEEDS VERIFICATION | Android + Expo Go; execute script below on small/large devices, no P1/P2 defects. |
| Admin device workflow | NEEDS VERIFICATION | Android + Expo Go; execute script below, record evidence, no P1/P2 defects. |
| Milestone 3 third-party API | NOT IMPLEMENTED | Owner asked to defer. When named, use server-side adapter, docs/sandbox, response validation and tests; no mobile secrets. |
| Automatic ZAAD/eDahab verification | NOT IMPLEMENTED | Requires owner decision, provider docs and credentials; manual verification remains current behavior. |
| Production reset-code delivery | NEEDS VERIFICATION | Owner chooses SMS/email; configure and test delivery/expiry/throttling. |
| Mobile env hygiene | PARTIALLY COMPLETE | Local mobile .gitignore now excludes .env and retains .env.example. Owner keeps only EXPO_PUBLIC_API_URL in mobile/.env and server keys in server/.env; local env was not edited. |
| Git layout | NEEDS VERIFICATION | Owner confirms separate mobile Git root; no Git mutation made. |
| Production delivery | NEEDS VERIFICATION | Hosting, EAS/APK credentials, real assets/merchant data; production build and smoke check needed. |

## Manual device test script

Use a small Android (about 360×640) and a larger Android (about 412×915), Expo Go and API reachable over Wi-Fi. Record device, date, pass/fail and evidence.

### Customer
1. Welcome/register/login; invalid form, loading, server error.
2. Home/explore search and filters; restaurant/menu details.
3. Add/change/remove cart items; second-restaurant rule; restart and verify persistence.
4. Pickup/delivery checkout; address/payment validation; place order.
5. Submit ZAAD/eDahab reference and inspect awaiting-verification; inspect cash instructions.
6. Track admin state changes; timeline/polling, payment, cancellation and rating rules.
7. Edit profile; add/edit/delete/default address; change password; logout/protected route.
8. Repeat key paths offline/slow network, large text and Android back.

### Admin
1. Admin login and role separation.
2. Dashboard/refresh/open state; order filters/search.
3. Accept, progress valid states, reject with reason; check customer update.
4. Menu/category CRUD, availability, valid image upload and invalid/oversized upload errors.
5. Manually confirm/reject payment; resubmission, cash receipt, refund.
6. Edit restaurant profile/hours/fulfillment/fees/payment methods; reload.
7. Search/open customer details; update admin profile/password; logout.
8. Repeat key paths offline/slow network, large text and Android back.

**Done when:** both sizes pass applicable cases without P1/P2 defects and evidence is recorded here and in PROJECT_AUDIT.md. Physical execution remains outstanding.
