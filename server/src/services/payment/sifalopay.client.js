/**
 * SifaloPay e-Wallet API (https://developer.sifalopay.com/docs/e-wallet-api).
 * Only talks HTTP and translates answers; it never changes a payment.
 *
 * Every answer becomes one of:
 *   paid       verify says success and 601. The only outcome that may confirm a payment.
 *   waiting    603, the customer still has to approve on the phone
 *   failed     600 or 604: definitely not paid
 *   not_found  SifaloPay never received this charge
 *   config     wrong API key or a malformed request
 *   unknown    timeout, network error or an unexpected answer: the money may have moved
 */
const env = require('../../config/env');

// eDahab can take about a minute; SifaloPay asks for 120 s on charges.
const CHARGE_TIMEOUT_MS = 120_000;
const VERIFY_TIMEOUT_MS = 20_000;

const GATEWAYS = { zaad: 'waafi', edahab: 'edahab' };
const DECLINED = 'The payment was declined or not approved.';
const OFFLINE =
  'We could not reach the payment service. You were not charged. Please try again in a moment.';
const NO_BALANCE = 'There is not enough money in this wallet.';

const isConfigured = () =>
  env.PAYMENT_PROVIDER === 'sifalopay' && Boolean(env.SIFALO_API_USER && env.SIFALO_API_KEY);

async function post(path, body, { auth = false, timeout }) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const pair = `${env.SIFALO_API_USER}:${env.SIFALO_API_KEY}`;
    headers.Authorization = `Basic ${Buffer.from(pair).toString('base64')}`;
  }
  const res = await fetch(`${env.sifaloGatewayUrl}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
    redirect: 'error',
  });
  return res.json();
}

/**
 * True only when no connection was ever made, so the request cannot have arrived. A connection
 * that was made and then lost is different: the charge may have gone through.
 */
function neverConnected(err) {
  const cause = err?.cause;
  const refused = ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT'];
  if (refused.includes(cause?.code)) return true;
  const tries = cause?.errors?.length ? cause.errors : [cause];
  return tries.every((e) => e?.syscall === 'connect');
}

const declineReason = (code) => (code === '604' ? NO_BALANCE : DECLINED);

/** Asks the customer's wallet for the money. Must be called once per orderRef. */
async function charge({ method, phone, amountCents, orderRef }) {
  let data;
  try {
    data = await post(
      '/',
      {
        account: phone.replace(/^\+/, ''),
        gateway: GATEWAYS[method],
        amount: (amountCents / 100).toFixed(2),
        currency: 'USD',
        order_id: orderRef,
      },
      { auth: true, timeout: CHARGE_TIMEOUT_MS },
    );
  } catch (err) {
    if (neverConnected(err)) return { outcome: 'failed', reason: OFFLINE };
    return { outcome: 'unknown' };
  }
  const code = String(data?.code);
  const sid = data?.sid ? String(data.sid) : undefined;
  // 601 is confirmed through verify, which also reports the amount.
  if (code === '601' || code === '603') return { outcome: 'waiting', sid };
  if (code === '600' || code === '604') {
    return { outcome: 'failed', sid, reason: declineReason(code) };
  }
  if (code === '0' || code === '404') return { outcome: 'config' };
  return { outcome: 'unknown', sid };
}

/** The source of truth. Prefers the sid; the order reference is the fallback after a timeout. */
async function verify({ sid, orderRef }) {
  let data;
  try {
    data = await post('/verify.php', sid ? { sid } : { order_id: orderRef }, {
      timeout: VERIFY_TIMEOUT_MS,
    });
  } catch {
    return { outcome: 'unknown' };
  }
  const code = String(data?.code);
  // The answer must be about this charge.
  if (data?.order_id && data.order_id !== orderRef) return { outcome: 'unknown' };
  if (sid && data?.sid && String(data.sid) !== sid) return { outcome: 'unknown' };
  if (!data?.sid) {
    const missing = !sid && /not found/i.test(data?.response || '');
    return { outcome: missing ? 'not_found' : 'unknown' };
  }

  const found = { sid: String(data.sid) };
  if (data.status === 'success' && code === '601') {
    return {
      ...found,
      outcome: 'paid',
      amountCents: Math.round(Number(data.amount) * 100),
      currency: data.currency,
    };
  }
  if (data.status === 'pending' && code === '603') return { ...found, outcome: 'waiting' };
  if (data.status === 'failed' && (code === '600' || code === '604')) {
    return { ...found, outcome: 'failed', reason: declineReason(code) };
  }
  return { ...found, outcome: 'unknown' };
}

module.exports = { isConfigured, charge, verify };
