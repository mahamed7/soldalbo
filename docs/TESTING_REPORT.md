# TESTING_REPORT.md

> Strategy owner: **Main Agent** · Suites & results: **Subagent 4** (E2E/security/regression) and each module owner (unit/integration).
> **Current status: no tests exist and none have been run.** Results are recorded only from real executions with pasted output.

---

## 1. Test levels

| Level | Tool | Location | Owner |
|---|---|---|---|
| Model & query | Jest + mongodb-memory-server | `server/tests/models`, `server/tests/queries` | S3 |
| API integration (per module) | Jest + supertest | `server/tests/{auth,orders,payments}` · `{catalog,profile,admin}` | Main · S2 |
| E2E API workflows | Jest + supertest | `server/tests/e2e/*-workflow.test.js` | S4 |
| Security | Jest + supertest | `server/tests/e2e/security.test.js` | S4 |
| Mobile components | jest-expo + RNTL | `mobile/**/__tests__` | S1 (UI kit, cart) · S4 (admin components with logic) |
| Manual device tests | Written scripts | §5 of this file | S4 executes with owner |

Coverage target: ≥ 80 % lines for `services/` and `middleware/`; every endpoint has at least one success, one validation failure and one authorization failure test.

## 2. Critical test cases (must exist before M4 sign-off)

### Auth (Main)
| ID | Case |
|---|---|
| T-AUTH-01 | Register normalizes phone, hashes password, returns tokens; duplicate phone → 409 |
| T-AUTH-02 | Customer cannot log in via `/auth/admin/login` and vice versa → 401 |
| T-AUTH-03 | Expired access token → 401 `TOKEN_EXPIRED`; refresh rotates; reused refresh token revokes all |
| T-AUTH-04 | Forgot password always 200; code expires after 10 min; 5 wrong attempts lock code; reset revokes sessions |
| T-AUTH-05 | Rate limit on login returns 429 |

### Orders (Main)
| ID | Case |
|---|---|
| T-ORD-01 | Prices recomputed from DB; tampered client prices ignored |
| T-ORD-02 | Same `Idempotency-Key` twice → one order |
| T-ORD-03 | Closed restaurant / not accepting orders → 422 `RESTAURANT_CLOSED` |
| T-ORD-04 | Unavailable or other-restaurant item → 422 `ITEM_UNAVAILABLE` |
| T-ORD-05 | Delivery without address → 400; delivery disabled → 422; below min order → 422 |
| T-ORD-06 | Every valid transition in the state machine succeeds; every invalid one → 409 |
| T-ORD-07 | Customer cancel only while pending |
| T-ORD-08 | Completing with unconfirmed mobile-money payment → 422 `PAYMENT_NOT_CONFIRMED`; cash with `confirmCashReceived` completes and confirms payment |
| T-ORD-09 | Order number format and daily sequence |
| T-ORD-10 | Rating only on completed, only once; restaurant average updated |

### Payments (Main)
| ID | Case |
|---|---|
| T-PAY-01 | Submit reference → `submitted`; order.paymentStatus mirrors |
| T-PAY-02 | Same reference for same method on another active payment → 409 |
| T-PAY-03 | Reject → customer can resubmit; attempts history kept; rejected ref can be reused only after rejection |
| T-PAY-04 | Confirm only from allowed states; cash confirm only when order ready/out for delivery |
| T-PAY-05 | Mark refunded only for confirmed payment of rejected/cancelled order |
| T-PAY-06 | Webhook endpoint returns 501 while no provider configured |
| T-PAY-07 | `mock` provider unavailable when `NODE_ENV=production` |

### Catalog, profile, admin modules (S2)
| ID | Case |
|---|---|
| T-CAT-01 | Filters (search, cuisine, fulfillment, openNow) and pagination |
| T-CAT-02 | Inactive restaurants / deleted items hidden |
| T-CAT-03 | `isOpenNow` correct for overnight hours (e.g. 18:00–02:00) in Africa/Mogadishu |
| T-PRO-01 | Addresses: only one default; max 10; cannot edit another user's address |
| T-ADM-01 | Menu CRUD; category must belong to restaurant; delete category with items → 409 |
| T-ADM-02 | Upload rejects non-image, > 3 MB, spoofed extension |
| T-ADM-03 | Restaurant settings: at least one fulfillment and one payment method enabled; merchant number required when enabled |
| T-ADM-04 | Dashboard numbers match seeded fixtures |

### Data (S3)
| ID | Case |
|---|---|
| T-DB-01 | Model validation for all required/enum/range rules |
| T-DB-02 | Unique and partial indexes (phone, email sparse, orderNumber, idempotency, transactionRef/refActive) |
| T-DB-03 | `salesByDay` zero-fills missing days and respects timezone boundaries |
| T-DB-04 | Seed is idempotent-safe (refuses in production, refuses without password) |

### Security (S4) — maps to SYSTEM_ARCHITECTURE §9
| ID | Case |
|---|---|
| T-SEC-01 | Admin A cannot read/modify Restaurant B's orders, payments, menu items, customers → 404 |
| T-SEC-02 | Customer A cannot read Customer B's orders/addresses → 404 |
| T-SEC-03 | Customer token on any `/admin/*` route → 403 |
| T-SEC-04 | NoSQL injection payloads (`{"$gt":""}`) rejected by validation |
| T-SEC-05 | Responses never contain `passwordHash`, `tokenHash`, `codeHash`, stack traces |
| T-SEC-06 | Oversized JSON body rejected |
| T-SEC-07 | Unknown fields stripped (e.g. `role: "admin"` on register ignored) |

### E2E workflows (S4)
| ID | Case |
|---|---|
| T-E2E-01 | Customer: register → browse → order (delivery, ZAAD) → submit ref → admin accept → preparing → out for delivery → confirm payment → completed → customer rates |
| T-E2E-02 | Pickup + cash: order → accept → preparing → ready → complete with cash confirmation |
| T-E2E-03 | Rejection: order → submit ref → admin confirms payment → admin rejects order → mark refunded |
| T-E2E-04 | Payment reference rejected → resubmitted → confirmed |

Where they live: T-E2E-01, -02 and -04 are in `server/tests/e2e/workflow.test.js`. T-E2E-03 is in `server/tests/payments/payments.test.js` ("marks refunds only for…"), and `workflow.test.js` adds a cancel-after-accept refund.

## 3. Mobile component tests
Button states, TextField error display, QuantityStepper bounds, CartContext (one basket per restaurant, persistence, totals), StatusBadge mapping, admin StatusUpdateSheet shows only valid next statuses.

## 4. Results log

| Date | Suite | Command | Passed | Failed | Run by | Output attached |
|---|---|---|---|---|---|---|
| 2026-12-08 | Server, all suites (18 files) | `cd server && npx jest --runInBand` | 196 | 0 | Main Agent | summary only |
| 2026-12-08 | Server E2E (`tests/e2e/security.test.js`, `workflow.test.js`) after adding the cash-pickup flow | `npx jest --runInBand tests/e2e` | 17 | 0 | Main Agent | summary only |
| 2026-12-08 | Server, all suites after formatting (18 files) | `cd server && npx jest --runInBand` | 197 | 0 | Main Agent | summary only |
| 2026-12-08 | Server orders, payments, E2E on a replica set (like Atlas) | `TEST_REPLSET=1 npx jest --runInBand tests/orders tests/payments tests/e2e` | 46 | 0 | Main Agent | summary only |
| 2026-12-08 | Postman collection vs live local server | `server/postman/SoDalbo-Milestone1.postman_collection.json` | 11 | 0 | Main Agent | summary only |
| 2026-12-08 | Mobile, all suites (15 files) | `cd mobile && npx tsc --noEmit && npx jest` | 140 | 0 | Main Agent | summary only |

## 5. Manual device test scripts (S4 writes at M3, executes at M4)
Devices: at least one small Android (≈ 360×640) and one large (≈ 412×915), Expo Go. Scripts follow the two prototype flows in UI_UX_GUIDE §10 plus offline mode, slow network (throttled), font scale 1.3×, Android back button behaviour.

## 6. Bug report template
```
ID: BUG-###   Severity: P1 (blocks workflow) | P2 (major) | P3 (minor) | P4 (cosmetic)
Area / screen / endpoint:
Steps to reproduce:
Expected:
Actual:
Evidence: (response body, screenshot description, log)
Suspected owner:
Status: Open | Fixed (awaiting verification) | Verified | Won't fix
```
