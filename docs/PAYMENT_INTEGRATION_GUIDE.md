# PAYMENT_INTEGRATION_GUIDE.md

> Architecture owner: **Main Agent**. Credentials, provider accounts and live activation: **Project owner only.**
> No agent requests, invents, stores, hardcodes or configures real payment credentials.

---

## 1. What the MVP does (and does not do)

| The app DOES | The app does NOT |
|---|---|
| Show the restaurant's **public merchant number** for ZAAD / eDahab and the exact amount | Charge the customer's wallet |
| Let the customer submit the **transaction reference** and the phone they paid from | Verify the reference with Telesom/Dahabshiil automatically |
| Let the restaurant admin **manually confirm or reject** the reference after checking their own merchant account | Claim a payment succeeded before an admin confirms it |
| Prevent the same reference being used for two active payments | Process refunds (admin refunds outside the app, then marks "Refunded") |
| Support cash when the restaurant enables it | Store any payment API keys |

UI rules: payment status `submitted` is always labelled **"Awaiting verification"**; only `confirmed` shows **"Paid"**. Admin confirm screens include the note: *"Confirming is a manual check. The app does not verify payments automatically."*

## 2. Payment state machine

```
           submit ref                 admin confirm
 pending ───────────────▶ submitted ───────────────▶ confirmed ──(order rejected/cancelled + refunded outside app)──▶ refunded
    │                        │
    │                        └── admin reject (reason) ──▶ rejected ── customer resubmits ──▶ submitted
    │
    └── (cash) admin confirms cash received when order is ready / out for delivery / on completion ──▶ confirmed
```

`orders.paymentStatus` is a denormalized copy written **only** by `payment.service`.

## 3. Code structure (Main Agent)

```
server/src/services/payment/
├── PaymentProvider.js     # interface (JSDoc) — every provider implements these methods
├── manual.provider.js     # default: reference submitted by customer, verified by admin
├── mock.provider.js       # tests/dev only; refuses to load when NODE_ENV=production
├── payment.service.js     # state machine, uniqueness, order sync, audit (attempts[])
└── index.js               # getProvider(method) based on PAYMENT_PROVIDER env
```

### Provider interface
```js
/**
 * @typedef {Object} PaymentProvider
 * @property {string} id                                   // 'manual' | 'mock' | '<provider>'
 * @property {(ctx:{payment, order, restaurant}) => Promise<{instructions:object}>} initiate
 *           // manual: returns { merchantNumber, amountCents, method }
 *           // real provider (future): may trigger a USSD push / return a checkout reference
 * @property {(ctx:{payment, transactionRef, payerPhone}) => Promise<{status:'submitted'|'confirmed'|'rejected', providerData?:object}>} submitReference
 *           // manual: always 'submitted' (admin verifies later)
 * @property {(ctx:{payment}) => Promise<{status, providerData?}>} checkStatus
 *           // manual: returns current status; real provider: queries provider API
 * @property {(req) => Promise<{paymentId, status, providerData}>} handleWebhook
 *           // manual: throws NOT_IMPLEMENTED (501)
 */
```

## 4. Environment variable placeholders

Only names — the owner fills values in their own `.env` (never committed; `.env` is gitignored).

```
PAYMENT_PROVIDER=manual
PAYMENT_ZAAD_API_URL=
PAYMENT_ZAAD_MERCHANT_ID=
PAYMENT_ZAAD_API_KEY=
PAYMENT_EDAHAB_API_URL=
PAYMENT_EDAHAB_MERCHANT_ID=
PAYMENT_EDAHAB_API_KEY=
PAYMENT_WEBHOOK_SECRET=
```
`config/env.js` treats them as optional while `PAYMENT_PROVIDER=manual`, and requires them only when a real provider is selected.

> Note: the restaurant **merchant number** shown to customers (stored in `restaurants.paymentMethods`) is public information the admin enters in settings — it is not an API credential.

## 5. Webhook requirements (for the future real integration)

Endpoint: `POST /api/v1/webhooks/payments/:provider` (currently returns 501).
When the owner integrates a provider, the adapter must:
1. Verify the signature (HMAC with `PAYMENT_WEBHOOK_SECRET` or the provider's documented method) over the **raw** body, using constant-time comparison. Reject unsigned/invalid requests with 401.
2. Reject events older than 5 minutes (timestamp check) to prevent replay; store processed event ids (idempotent processing).
3. Look up the payment by provider reference, never by data that the customer controls alone.
4. Verify amount and currency equal `payment.amountCents` / `USD` before confirming.
5. Move status only through `payment.service` (same state machine, same audit trail).
6. Respond 2xx quickly; log without secrets or full phone numbers.

## 6. Owner responsibilities & go-live checklist

| # | Owner task |
|---|---|
| P-1 | Open merchant accounts with the chosen providers (or an aggregator) and obtain API documentation and sandbox access |
| P-2 | Put credentials only in the server's environment (hosting dashboard or local `.env`) |
| P-3 | Implement or supervise the provider adapter (`<provider>.provider.js`) against the interface above — the Main Agent can review code you share, **without** being given secrets |
| P-4 | Configure webhook URL + secret in the provider dashboard |
| P-5 | Test in sandbox: success, failure, timeout, duplicate webhook, wrong amount |
| P-6 | Switch `PAYMENT_PROVIDER` only after P-5 passes; keep manual verification as fallback |
| P-7 | Update this guide and the UI copy that says verification is manual |

## 7. For the defense demo

Use `PAYMENT_PROVIDER=manual` with seeded merchant numbers (obviously fake, e.g. `+252630000000`). Demonstrate: customer submits a made-up reference → admin confirms → status becomes Paid. Say clearly that verification is manual in this version and the provider adapter is the integration point for live payments.
