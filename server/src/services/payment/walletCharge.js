/**
 * Paying a ZAAD or eDahab order inside the app through SifaloPay.
 *
 *   pending / rejected ─start─▶ processing ─verify: paid──────▶ confirmed
 *                                   ├─verify: failed──────────▶ rejected (customer may try again)
 *                                   └─still unclear, or the amount differs ─▶ submitted (restaurant checks)
 *
 * Rules that protect the customer's money:
 *  - one charge per attempt: `processing` blocks a second one, and an unclear answer never frees it;
 *  - only SifaloPay's verify answer, with the right amount and currency, confirms a payment.
 */
const crypto = require('crypto');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { Payment } = require('../../models');
const { ORDER_STATUS: S, PAYMENT_STATUS: P } = require('../../constants');
const sifalo = require('./sifalopay.client');
const payments = require('./payment.service');

const CLOSED_ORDER = [S.REJECTED, S.CANCELLED, S.COMPLETED];
const CHECK_EVERY_MS = 5_000;
// Longer than a charge can take, so "not found" really means it never arrived.
const NOT_FOUND_AFTER_MS = 5 * 60_000;
const ASK_RESTAURANT_AFTER_MS = 15 * 60_000;
const WEBHOOK_MAX_AGE_S = 300;

const NEVER_ARRIVED = 'The payment request did not go through. You were not charged.';
const UNAVAILABLE = 'In-app payment is not available right now. You were not charged.';

const inApp = (payment) => payment.provider === 'sifalopay' && sifalo.isConfigured();

/** Customer taps Pay. Answers at once; the charge runs in the background and the app polls. */
async function start({ order, payerPhone }) {
  const payment = await Payment.findById(order.payment);
  if (!payment) throw ApiError.notFound();
  if (!inApp(payment)) throw ApiError.invalidTransition('This order is not paid in the app');
  if (CLOSED_ORDER.includes(order.status)) {
    throw ApiError.invalidTransition(`This order is ${order.status}`);
  }
  if (![P.PENDING, P.REJECTED].includes(payment.status)) {
    throw ApiError.invalidTransition('A payment for this order was already started');
  }

  const attempt = payment.attempts.length + 1;
  // Order numbers repeat between databases, so part of the payment id makes this unique.
  const orderRef = `${order.orderNumber}-${payment.id.slice(-8)}-${attempt}`.toUpperCase();
  const now = new Date();
  const started = await payments.move(payment, [P.PENDING, P.REJECTED], {
    $set: {
      status: P.PROCESSING,
      payerPhone,
      submittedAt: now,
      providerData: {
        orderRef,
        mode: env.SIFALO_MODE,
        startedAt: now,
        nextCheckAt: new Date(+now + CHECK_EVERY_MS),
      },
    },
    $unset: { rejectionReason: 1, reviewedAt: 1, reviewedBy: 1, reviewNote: 1, transactionRef: 1 },
    $push: {
      attempts: { transactionRef: orderRef, payerPhone, submittedAt: now, result: 'submitted' },
    },
  });
  runCharge(started).catch((err) => console.error('[sifalopay] charge:', err.message));
  return started;
}

async function runCharge(payment) {
  const { orderRef } = payment.providerData;
  const result = await sifalo.charge({
    method: payment.method,
    phone: payment.payerPhone,
    amountCents: payment.amountCents,
    orderRef,
  });
  if (result.outcome === 'config') {
    console.error('[sifalopay] charge refused: check SIFALO_API_USER, SIFALO_API_KEY, SIFALO_MODE');
    return finish(payment, 'rejected', { reason: UNAVAILABLE });
  }
  if (result.outcome === 'failed') return finish(payment, 'rejected', result);
  if (result.sid) {
    await Payment.updateOne(
      { _id: payment._id, 'providerData.orderRef': orderRef },
      { $set: { 'providerData.sid': result.sid } },
    );
  }
  return check(await Payment.findById(payment._id));
}

/** Ends the current attempt. Does nothing when another request already did. */
async function finish(payment, result, { sid, reason, note } = {}) {
  const status = { confirmed: P.CONFIRMED, rejected: P.REJECTED, submitted: P.SUBMITTED }[result];
  const ref = (sid || payment.providerData.sid || payment.providerData.orderRef).toUpperCase();
  const i = payment.attempts.length - 1;
  const set = { status, refActive: status !== P.REJECTED, [`attempts.${i}.result`]: result };
  if (status !== P.REJECTED) set.transactionRef = ref;
  if (status !== P.SUBMITTED) set.reviewedAt = new Date();
  if (sid) set['providerData.sid'] = sid;
  if (reason) Object.assign(set, { rejectionReason: reason, [`attempts.${i}.reason`]: reason });
  if (note) set.reviewNote = note;
  // A late "paid" may still confirm a payment that was handed to the restaurant.
  const from = status === P.CONFIRMED ? [P.PROCESSING, P.SUBMITTED] : [P.PROCESSING];
  try {
    return await payments.move(
      payment,
      from,
      { $set: set, $unset: { 'providerData.nextCheckAt': 1 } },
      // A late answer about an earlier attempt must never end a newer one.
      { 'providerData.orderRef': payment.providerData.orderRef },
    );
  } catch (err) {
    if (err.code === 'INVALID_STATUS_TRANSITION') return null;
    throw err;
  }
}

/** Asks SifaloPay how the current attempt ended and records the answer. */
async function check(payment) {
  if (!payment || ![P.PROCESSING, P.SUBMITTED].includes(payment.status)) return null;
  const { orderRef, sid, startedAt, mode } = payment.providerData || {};
  if (!orderRef) return null;
  // Two servers may share a database. Staging does not know live payments, and the other way round.
  if (mode && mode !== env.SIFALO_MODE) return null;
  const answer = await sifalo.verify({ sid, orderRef });

  if (answer.outcome === 'paid') {
    if (answer.amountCents === payment.amountCents && answer.currency === payment.currency) {
      return finish(payment, 'confirmed', { sid: answer.sid });
    }
    return finish(payment, 'submitted', {
      sid: answer.sid,
      note: `SifaloPay reports ${answer.amountCents / 100} ${answer.currency}, which is not the order total. Check it before confirming.`,
    });
  }
  if (payment.status !== P.PROCESSING) return null;
  if (answer.outcome === 'failed') return finish(payment, 'rejected', answer);

  const age = Date.now() - new Date(startedAt).getTime();
  if (answer.outcome === 'not_found' && age > NOT_FOUND_AFTER_MS) {
    return finish(payment, 'rejected', { reason: NEVER_ARRIVED });
  }
  if (age > ASK_RESTAURANT_AFTER_MS) {
    return finish(payment, 'submitted', {
      sid: answer.sid,
      note: 'SifaloPay did not confirm this payment in time. Look it up in the SifaloPay portal before confirming.',
    });
  }
  const set = {
    // Slower once it is clear the customer is not approving straight away.
    'providerData.nextCheckAt': new Date(Date.now() + (age > 180_000 ? 30_000 : CHECK_EVERY_MS)),
  };
  if (answer.sid) set['providerData.sid'] = answer.sid;
  await Payment.updateOne({ _id: payment._id, 'providerData.orderRef': orderRef }, { $set: set });
  return null;
}

/** Follows up every open payment, also after a server restart or when the app was closed. */
async function sweep(now = new Date()) {
  const due = await Payment.find({
    status: P.PROCESSING,
    'providerData.mode': { $in: [env.SIFALO_MODE, null] },
    'providerData.nextCheckAt': { $lte: now },
  }).limit(20);
  await Promise.allSettled(due.map(check));
}

function startSweeper() {
  if (!sifalo.isConfigured()) return () => {};
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    await sweep().catch((err) => console.error('[sifalopay] check:', err.message));
    busy = false;
  }, CHECK_EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}

/**
 * Portal webhook (signed). It only says "look now": the result still comes from verify, so a
 * repeated or replayed delivery cannot change anything.
 */
async function handleWebhook(req) {
  if (!sifalo.isConfigured() || !env.SIFALO_WEBHOOK_SECRET) {
    throw new ApiError(501, 'NOT_IMPLEMENTED', 'Payment webhooks are not configured');
  }
  const timestamp = req.get('X-Sifalo-Timestamp') || '';
  const given = Buffer.from(req.get('X-Sifalo-Signature') || '');
  const expected = Buffer.from(
    `v1=${crypto
      .createHmac('sha256', env.SIFALO_WEBHOOK_SECRET)
      .update(`${timestamp}.`)
      .update(req.rawBody || '')
      .digest('hex')}`,
  );
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (
    given.length !== expected.length ||
    !crypto.timingSafeEqual(given, expected) ||
    !(age <= WEBHOOK_MAX_AGE_S)
  ) {
    throw ApiError.unauthenticated('Invalid signature');
  }
  const orderRef = String(req.body?.order_id || '');
  const payment = orderRef && (await Payment.findOne({ 'providerData.orderRef': orderRef }));
  if (payment) check(payment).catch((err) => console.error('[sifalopay] webhook:', err.message));
}

/** Customers must not cancel while their wallet may be paying. */
async function assertNotPaying(order) {
  const open = await Payment.exists({ _id: order.payment, status: P.PROCESSING });
  if (open) {
    throw ApiError.invalidTransition('Your payment is being processed. Wait until it finishes.');
  }
}

module.exports = { inApp, start, check, sweep, startSweeper, handleWebhook, assertNotPaying };
