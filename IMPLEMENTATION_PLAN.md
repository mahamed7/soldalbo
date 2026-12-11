# Implementation Plan

**Prepared:** 2026-12-11 after source/document review.

| ID | Task and status | Files | Dependencies | Approach | Tests and completion criteria |
|---|---|---|---|---|---|
| 1 | Audit and document state — COMPLETE | PROJECT_AUDIT.md, REMAINING_TASKS.md, this file | Source/docs | Compare actual routes, contracts, tests and progress notes. | Statuses match inspected source and executed checks. |
| 2 | Protect mobile env config — PARTIALLY COMPLETE | mobile/.gitignore; local mobile/.env owner-managed | Nested mobile Git root | Ignore rule is added and verified; .env.example remains unignored. Do not rewrite local env. Owner removes server-only keys. | Verified: .env ignored, example retained. Owner removes server-only keys from local config. |
| 3 | Baseline verification — COMPLETE | None | Installed packages/local MongoDB | Run lint, typecheck, test suites, Android export and health route. | Results recorded; all automated checks pass; warnings disclosed. |
| 4 | Physical device QA — NEEDS VERIFICATION | Customer/admin routes; REMAINING_TASKS.md | Two Android devices, Expo Go, API over Wi-Fi | Execute scripts, fix reproducible in-scope defects, rerun checks. | Both sizes pass applicable flows; no open P1/P2; evidence recorded. |
| 5 | Third-party API — DEFERRED | Future server adapter/route/validator/tests/env example | Owner service choice, API docs and sandbox | Owner asked to leave unspecified. Implement server-side only after selection; validate responses and failures. | Sandbox success/failure/timeout tests pass; no secret in app. |
| 6 | Production services/delivery — NEEDS VERIFICATION | Server notifier/payment config and deployment docs | Owner provider decisions/credentials/hosting | Retain console notifier/manual payment defaults pending owner decisions. | Sandbox and production smoke checks pass; owner controls live transactions. |
| 7 | Confirm Git layout — NEEDS VERIFICATION | Git metadata only if owner directs | Owner confirms nested mobile repo intent | Do not commit, push or restructure here. | Owner-approved repository layout. |

## Order
1. Audit and plan before source edits.
2. Add mobile env ignore protection.
3. Verify ignore behavior and rerun required checks.
4. Hand off device checklist and deferred provider work.
5. Complete provider and production tasks after owner decisions.
