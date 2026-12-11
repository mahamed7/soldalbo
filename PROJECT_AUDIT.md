# SoDalbo Project Audit

**Date:** 2026-12-11. **Scope:** project documentation, mobile and server source. Local .env values were not read or reproduced.

## Assessment
The codebase is an integrated MVP, not a scaffold. Customer/admin screens, API services, Express endpoints, MongoDB models and automated tests exist. Typecheck, both linters, mobile/server suites, Android static export and local health check were run. Full physical-device workflows, production services and deployment remain unverified. The course third-party API is unnamed and deferred at the owner's request.

## Architecture and integrations
- Mobile: Expo SDK 58.1, RN 0.88, TypeScript, Expo Router under mobile/app, shared code under mobile/src, React Query, Axios, SecureStore, AsyncStorage, Expo Image/Image Picker.
- Backend: Node 20+, Express 4, CommonJS, Mongoose 8, Zod; route/controller/service/model/query layers, JWT refresh rotation, roles/restaurant scoping, rate limits and upload validation.
- DB: eight models (User, Restaurant, MenuItem, Order, Payment, RefreshToken, PasswordReset, Counter); catalog/dashboard/customer queries.
- Integrations: local MongoDB verified; manual ZAAD/eDahab reference review and cash; provider interface + test mock; local-disk images; development console password-reset notifier. No live payment, SMS/email or selected third-party API.
- Git: mobile resolves to a separate new repo with no commits and all app files untracked. Server resolves to parent repo main...origin/main. No Git operation was performed.

## Status

| Requirement | Status | Evidence / gap |
|---|---|---|
| Expo routing, auth and role guards | COMPLETE | All route groups exist; Android bundle export succeeded. |
| Customer discovery/cart/checkout/orders/profile | PARTIALLY COMPLETE | Screens, APIs and hooks exist; automated tests pass; phone workflow not run. |
| Admin dashboard/orders/menu/payments/settings/customers | PARTIALLY COMPLETE | Screens/API exist and tests pass; phone workflow not run. |
| Express API, validation, auth, business rules | COMPLETE | 18 server suites, 197 tests pass. |
| MongoDB persistence | COMPLETE | Local DB connected; health reports DB up; persistence tests pass. Atlas from another network not retested. |
| Manual payment flow | COMPLETE | Reference submission/admin verification exists; explicitly manual. |
| Automatic payment verification | NOT IMPLEMENTED | Out of current MVP; provider docs/credentials absent. |
| Course third-party API | NOT IMPLEMENTED | Docs don't name it; owner asked to defer. |
| Two-device manual QA | NEEDS VERIFICATION | Not run; checklist added to REMAINING_TASKS.md. |
| Production notifier/hosting/assets | NEEDS VERIFICATION | Owner choices/configuration required. |
| Mobile env hygiene | PARTIALLY COMPLETE | Nested mobile repo initially showed .env untracked. The .gitignore now ignores .env while leaving .env.example visible; existing local env was not read/edited. |

## Findings and limits
- No unfinished-function TODOs/placeholders found. Webhook 501, manual payments and console notifier are intentional boundaries.
- Mobile lint: 0 errors, 12 warnings (Hook Form watch, import style, hook dependency).
- First Android export failed because sandbox denied Hermes execution; elevated rerun succeeded.
- Server started, connected to local MongoDB and returned HTTP 200, db up at /api/v1/health.
- Expo printed mobile .env variable names including MONGODB_URI; values were not read. Mobile source uses EXPO_PUBLIC_API_URL only. Keep server credentials in server/.env and remove server-only keys from mobile/.env.
- Verification does not establish device rendering, external provider behavior or production deployment.
