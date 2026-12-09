/**
 * PaymentProvider interface (docs/PAYMENT_INTEGRATION_GUIDE.md §3).
 * Every provider exports an object with these members:
 *
 * @typedef {Object} PaymentProvider
 * @property {string} id  'manual' | 'mock' | '<provider>'
 * @property {(ctx:{payment, order, restaurant}) => Promise<{instructions:object}>} initiate
 *   manual: returns { merchantNumber, amountCents, method }
 * @property {(ctx:{payment, transactionRef, payerPhone}) =>
 *   Promise<{status:'submitted'|'confirmed'|'rejected', providerData?:object}>} submitReference
 *   manual: always 'submitted'; the restaurant admin verifies later
 * @property {(ctx:{payment}) => Promise<{status:string, providerData?:object}>} checkStatus
 * @property {(req) => Promise<{paymentId, status, providerData}>} handleWebhook
 *   manual: throws 501 NOT_IMPLEMENTED
 *
 * A real provider adapter is the project owner's work (P-3). Its credentials come only from
 * environment variables; no provider code here holds or asks for credentials.
 */
const REQUIRED = ['id', 'initiate', 'submitReference', 'checkStatus', 'handleWebhook'];

function assertProvider(p) {
  const missing = REQUIRED.filter((k) => !p || p[k] === undefined);
  if (missing.length) throw new Error(`Payment provider is missing: ${missing.join(', ')}`);
  return p;
}

module.exports = { assertProvider };
