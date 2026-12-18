/**
 * Payment state machine (PAYMENT_INTEGRATION_GUIDE §2). The only code that changes
 * payments.status, and the only writer of the denormalized orders.paymentStatus.
 *
 *   pending ─submit ref─▶ submitted ─admin confirm─▶ confirmed ─(order rejected/cancelled)─▶ refunded
 *                            └─admin reject─▶ rejected ─customer resubmits─▶ submitted
 *   cash: pending ─admin confirms cash (order ready / out for delivery, or on completion)─▶ confirmed
 *
 * Nothing here contacts ZAAD or eDahab. A confirmation is the admin's manual check, except for
 * payments made in the app through SifaloPay (walletCharge.js).
 */
const ApiError = require('../../utils/ApiError');
const { Payment, Order } = require('../../models');
const notify = require('../notification.service');
const { ORDER_STATUS: S, PAYMENT_STATUS: P, PAYMENT_METHODS: M } = require('../../constants');
const { getProvider } = require('./index');

const WALLETS = [M.ZAAD, M.EDAHAB];
const CLOSED_ORDER = [S.REJECTED, S.CANCELLED, S.COMPLETED];

async function syncOrder(payment, session) {
  await Order.updateOne(
    { _id: payment.order },
    { paymentStatus: payment.status },
    session ? { session } : {},
  );
}

/** Creates the pending payment for a new order. */
async function createForOrder({ order, restaurant, paymentId, session }) {
  // Cash never goes through a payment provider.
  const provider = order.paymentMethod === M.CASH ? getProvider('manual') : getProvider();
  const [payment] = await Payment.create(
    [
      {
        _id: paymentId,
        order: order._id,
        restaurant: restaurant._id,
        customer: order.customer,
        method: order.paymentMethod,
        amountCents: order.totalCents,
        currency: 'USD',
        status: P.PENDING,
        provider: provider.id,
      },
    ],
    session ? { session } : {},
  );
  await provider.initiate({ payment, order, restaurant });
  return payment;
}

/**
 * Moves a payment from one of `fromStatuses`, atomically: if another request changed it first,
 * this one gets 409 instead of overwriting.
 */
async function move(payment, fromStatuses, update, match = {}) {
  let updated;
  try {
    updated = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $in: fromStatuses }, ...match },
      update,
      { new: true, runValidators: true },
    );
  } catch (err) {
    if (err && err.code === 11000) {
      throw ApiError.conflict('This transaction reference has already been used', [
        { path: 'transactionRef', message: 'Already used for another payment' },
      ]);
    }
    throw err;
  }
  if (!updated) throw ApiError.invalidTransition('This payment changed. Refresh and try again.');
  await syncOrder(updated);
  notify.paymentChanged(updated);
  return updated;
}

const lastAttempt = (payment) => Math.max(0, (payment.attempts || []).length - 1);

/** Customer submits the reference of a ZAAD / eDahab transfer. */
async function submitReference({ order, transactionRef, payerPhone }) {
  const payment = await Payment.findById(order.payment);
  if (!payment) throw ApiError.notFound();
  if (!WALLETS.includes(payment.method)) {
    throw ApiError.invalidTransition('Cash orders are paid to the restaurant directly');
  }
  if (CLOSED_ORDER.includes(order.status)) {
    throw ApiError.invalidTransition(`This order is ${order.status}`);
  }
  if (![P.PENDING, P.REJECTED].includes(payment.status)) {
    throw ApiError.invalidTransition('A reference was already submitted for this payment');
  }

  // Payments made for SifaloPay fall back to manual references when it is switched off.
  const provider = require('./walletCharge').inApp(payment) ? 'sifalopay' : 'manual';
  const result = await getProvider(provider).submitReference({
    payment,
    transactionRef,
    payerPhone,
  });
  const now = new Date();
  const status = result.status === P.CONFIRMED ? P.CONFIRMED : P.SUBMITTED;
  return move(payment, [P.PENDING, P.REJECTED], {
    $set: {
      status,
      transactionRef,
      payerPhone,
      submittedAt: now,
      refActive: true,
      ...(result.providerData ? { providerData: result.providerData } : {}),
    },
    $unset: { rejectionReason: 1, reviewedAt: 1, reviewedBy: 1 },
    $push: { attempts: { transactionRef, payerPhone, submittedAt: now, result: status } },
  });
}

async function findForRestaurant(paymentId, restaurantId) {
  const payment = await Payment.findOne({ _id: paymentId, restaurant: restaurantId });
  if (!payment) throw ApiError.notFound('Payment not found');
  return payment;
}

/** Admin confirms after checking their own merchant account (or receiving cash). */
async function confirm({ paymentId, restaurantId, adminId, note }) {
  const payment = await findForRestaurant(paymentId, restaurantId);
  const now = new Date();
  const set = { status: P.CONFIRMED, reviewedAt: now, reviewedBy: adminId };
  if (note) set.reviewNote = note;

  if (WALLETS.includes(payment.method)) {
    if (payment.status !== P.SUBMITTED) {
      throw ApiError.invalidTransition('Only a submitted reference can be confirmed');
    }
    set[`attempts.${lastAttempt(payment)}.result`] = 'confirmed';
    return move(payment, [P.SUBMITTED], { $set: set });
  }

  // Cash: when the order is handed over.
  const order = await Order.findById(payment.order).select('status');
  if (payment.status !== P.PENDING) {
    throw ApiError.invalidTransition('This cash payment is not waiting for confirmation');
  }
  if (![S.READY_FOR_PICKUP, S.OUT_FOR_DELIVERY].includes(order?.status)) {
    throw ApiError.invalidTransition(
      'Confirm cash when the order is ready for pickup or out for delivery',
    );
  }
  return move(payment, [P.PENDING], { $set: set });
}

/** Used by order.service when completing a cash order with confirmCashReceived. */
async function confirmCashOnCompletion({ payment, adminId }) {
  if (payment.method !== M.CASH || payment.status !== P.PENDING) return payment;
  return move(payment, [P.PENDING], {
    $set: { status: P.CONFIRMED, reviewedAt: new Date(), reviewedBy: adminId },
  });
}

async function reject({ paymentId, restaurantId, adminId, reason }) {
  const payment = await findForRestaurant(paymentId, restaurantId);
  if (payment.status !== P.SUBMITTED) {
    throw ApiError.invalidTransition('Only a submitted reference can be rejected');
  }
  const i = lastAttempt(payment);
  return move(payment, [P.SUBMITTED], {
    $set: {
      status: P.REJECTED,
      refActive: false, // the customer may resubmit; the reference is free again
      rejectionReason: reason,
      reviewedAt: new Date(),
      reviewedBy: adminId,
      [`attempts.${i}.result`]: 'rejected',
      [`attempts.${i}.reason`]: reason,
    },
  });
}

/** After the admin refunded the customer outside the app. */
async function markRefunded({ paymentId, restaurantId, adminId, note }) {
  const payment = await findForRestaurant(paymentId, restaurantId);
  if (payment.status !== P.CONFIRMED) {
    throw ApiError.invalidTransition('Only a confirmed payment can be marked refunded');
  }
  const order = await Order.findById(payment.order).select('status');
  if (![S.REJECTED, S.CANCELLED].includes(order?.status)) {
    throw ApiError.invalidTransition('Refunds are only for rejected or cancelled orders');
  }
  return move(payment, [P.CONFIRMED], {
    $set: {
      status: P.REFUNDED,
      refundedAt: new Date(),
      reviewedBy: adminId,
      reviewNote: note,
    },
  });
}

module.exports = {
  move,
  createForOrder,
  submitReference,
  confirm,
  confirmCashOnCompletion,
  reject,
  markRefunded,
  findForRestaurant,
  syncOrder,
};
