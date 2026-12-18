/**
 * Orders (MA-06). Creation follows SYSTEM_ARCHITECTURE §4 "Order creation";
 * status changes go through orderStateMachine; payment changes through payment.service.
 */
const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { isOpenNow, orderDateKey } = require('../utils/time');
const { normalizePhone } = require('../utils/phone');
const { toSkip, buildMeta } = require('../utils/pagination');
const { ORDER_POPULATE, ADMIN_ORDER_POPULATE } = require('../utils/serialize');
const { canUseTransactions } = require('../config/db');
const { Order, Restaurant, MenuItem, Counter, Payment } = require('../models');
const {
  ORDER_STATUS: S,
  ACTIVE_ORDER_STATUSES,
  FINAL_ORDER_STATUSES,
  PAYMENT_STATUS: P,
  PAYMENT_METHODS: M,
} = require('../constants');
const { assertTransition } = require('./orderStateMachine');
const payments = require('./payment/payment.service');
const walletCharge = require('./payment/walletCharge');
const notify = require('./notification.service');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function nextOrderNumber(now, session) {
  const key = orderDateKey(now);
  const seq = await Counter.next(`order-${key}`, session);
  return `SD-${key}-${String(seq).padStart(4, '0')}`;
}

function loadPopulated(id, admin = false) {
  return Order.findById(id).populate(admin ? ADMIN_ORDER_POPULATE : ORDER_POPULATE);
}

// ─── Customer ──────────────────────────────────────────────────────────────

/** Returns { order, replay }. replay = true when this Idempotency-Key was already used. */
async function createOrder(customer, body, idempotencyKey) {
  const existing = await Order.findOne({ customer: customer._id, idempotencyKey });
  if (existing) return { order: await loadPopulated(existing._id), replay: true };

  const restaurant = await Restaurant.findOne({ _id: body.restaurantId, isActive: true });
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  if (!isOpenNow(restaurant)) {
    throw ApiError.unprocessable('RESTAURANT_CLOSED', `${restaurant.name} is closed right now`);
  }

  const f = restaurant.fulfillment;
  const delivery = body.fulfillmentType === 'delivery';
  if ((delivery && !f.deliveryEnabled) || (!delivery && !f.pickupEnabled)) {
    throw ApiError.unprocessable(
      'FULFILLMENT_NOT_AVAILABLE',
      `${restaurant.name} does not offer ${body.fulfillmentType}`,
    );
  }

  const method = restaurant.paymentMethods?.[body.paymentMethod];
  if (!method?.enabled || (body.paymentMethod !== M.CASH && !method.merchantNumber)) {
    throw ApiError.unprocessable(
      'PAYMENT_METHOD_NOT_AVAILABLE',
      `${restaurant.name} does not accept this payment method`,
    );
  }

  // Prices always come from the database; anything the client sent is ignored (S-6).
  const ids = [...new Set(body.items.map((i) => i.menuItemId))];
  const found = await MenuItem.find({ _id: { $in: ids }, restaurant: restaurant._id });
  const byId = new Map(found.map((m) => [m.id, m]));
  const unavailable = body.items
    .map((line, index) => ({ line, index, item: byId.get(line.menuItemId) }))
    .filter(({ item }) => !item || item.isDeleted || !item.isAvailable);
  if (unavailable.length) {
    throw ApiError.unprocessable(
      'ITEM_UNAVAILABLE',
      'Some items are no longer available',
      unavailable.map(({ line, index, item }) => ({
        path: `items.${index}.menuItemId`,
        message: item && !item.isDeleted ? `${item.name} is not available` : 'Item not found',
        menuItemId: line.menuItemId,
      })),
    );
  }

  const items = body.items.map((line) => {
    const item = byId.get(line.menuItemId);
    return {
      menuItem: item._id,
      name: item.name,
      imageUrl: item.imageUrl || '',
      unitPriceCents: item.priceCents,
      quantity: line.quantity,
      specialInstructions: line.specialInstructions || '',
      lineTotalCents: item.priceCents * line.quantity,
    };
  });
  const subtotalCents = items.reduce((sum, l) => sum + l.lineTotalCents, 0);
  if (subtotalCents < (f.minOrderCents || 0)) {
    throw ApiError.unprocessable(
      'MIN_ORDER_NOT_MET',
      `The minimum order at ${restaurant.name} is $${(f.minOrderCents / 100).toFixed(2)}`,
      [{ path: 'items', message: 'Below the minimum order', minOrderCents: f.minOrderCents }],
    );
  }
  const deliveryFeeCents = delivery ? f.deliveryFeeCents || 0 : 0;

  const now = new Date();
  const orderId = new mongoose.Types.ObjectId();
  const paymentId = new mongoose.Types.ObjectId();

  const build = async (session) => {
    const [order] = await Order.create(
      [
        {
          _id: orderId,
          orderNumber: await nextOrderNumber(now, session),
          customer: customer._id,
          restaurant: restaurant._id,
          idempotencyKey,
          items,
          subtotalCents,
          deliveryFeeCents,
          totalCents: subtotalCents + deliveryFeeCents,
          fulfillmentType: body.fulfillmentType,
          deliveryAddress: delivery ? body.deliveryAddress : undefined,
          contact: body.contact,
          customerNote: body.customerNote,
          status: S.PENDING,
          statusHistory: [{ status: S.PENDING, at: now, by: customer._id, byRole: 'customer' }],
          paymentMethod: body.paymentMethod,
          paymentStatus: P.PENDING,
          payment: paymentId,
        },
      ],
      session ? { session } : {},
    );
    await payments.createForOrder({ order, restaurant, paymentId, session });
  };

  try {
    if (canUseTransactions()) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(() => build(session));
      } finally {
        await session.endSession();
      }
    } else {
      // Standalone MongoDB (local dev): ordered writes with a compensating delete.
      try {
        await build();
      } catch (err) {
        await Promise.all([
          Order.deleteOne({ _id: orderId }),
          Payment.deleteOne({ _id: paymentId }),
        ]);
        throw err;
      }
    }
  } catch (err) {
    // Two requests with the same key at once: the second one returns the first order.
    if (err && err.code === 11000 && err.keyPattern?.idempotencyKey) {
      const first = await Order.findOne({ customer: customer._id, idempotencyKey });
      if (first) return { order: await loadPopulated(first._id), replay: true };
    }
    throw err;
  }

  const order = await loadPopulated(orderId);
  notify.orderPlaced(order);
  return { order, replay: false };
}

async function listForCustomer(customerId, { scope, page, limit }) {
  const filter = { customer: customerId };
  if (scope === 'active') filter.status = { $in: ACTIVE_ORDER_STATUSES };
  if (scope === 'past') filter.status = { $in: FINAL_ORDER_STATUSES };
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(toSkip({ page, limit }))
      .limit(limit)
      .populate(ORDER_POPULATE),
    Order.countDocuments(filter),
  ]);
  return { orders, meta: buildMeta({ page, limit }, total) };
}

async function getForCustomer(customerId, orderId) {
  const order = await Order.findOne({ _id: orderId, customer: customerId }).populate(
    ORDER_POPULATE,
  );
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

/**
 * Applies a status change atomically: the update only matches while the order is still in
 * the status we checked, so two admins tapping at once cannot both succeed.
 */
async function applyTransition(order, to, actor, { note, set = {} } = {}) {
  const now = new Date();
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    {
      $set: { status: to, ...set },
      $push: {
        statusHistory: { status: to, at: now, by: actor._id, byRole: actor.role, note },
      },
    },
    { new: true },
  );
  if (!updated) throw ApiError.invalidTransition('This order changed. Refresh and try again.');
  notify.orderChanged(updated, to, actor.role, note);
  return updated;
}

async function cancelByCustomer(customer, orderId, reason) {
  const order = await Order.findOne({ _id: orderId, customer: customer._id });
  if (!order) throw ApiError.notFound('Order not found');
  assertTransition(order, S.CANCELLED, 'customer');
  await walletCharge.assertNotPaying(order);
  const text = reason || 'Cancelled by customer';
  await applyTransition(order, S.CANCELLED, customer, {
    note: text,
    set: { cancellationReason: text, cancelledBy: 'customer' },
  });
  return loadPopulated(order._id);
}

async function submitPaymentReference(customer, orderId, { transactionRef, payerPhone }) {
  const order = await Order.findOne({ _id: orderId, customer: customer._id });
  if (!order) throw ApiError.notFound('Order not found');
  await payments.submitReference({ order, transactionRef, payerPhone });
  return loadPopulated(order._id);
}

async function payInApp(customer, orderId, { payerPhone }) {
  const order = await Order.findOne({ _id: orderId, customer: customer._id });
  if (!order) throw ApiError.notFound('Order not found');
  await walletCharge.start({ order, payerPhone });
  return loadPopulated(order._id);
}

async function rate(customer, orderId, rating) {
  const order = await Order.findOne({ _id: orderId, customer: customer._id });
  if (!order) throw ApiError.notFound('Order not found');
  if (order.status !== S.COMPLETED) {
    throw ApiError.invalidTransition('Only completed orders can be rated');
  }
  // Only the first rating counts.
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: S.COMPLETED, rating: { $exists: false } },
    { $set: { rating } },
    { new: true },
  );
  if (!updated) throw ApiError.conflict('This order was already rated');

  // Running average, updated atomically in one pipeline update.
  await Restaurant.updateOne({ _id: order.restaurant }, [
    {
      $set: {
        'rating.average': {
          $round: [
            {
              $divide: [
                { $add: [{ $multiply: ['$rating.average', '$rating.count'] }, rating] },
                { $add: ['$rating.count', 1] },
              ],
            },
            1,
          ],
        },
        'rating.count': { $add: ['$rating.count', 1] },
      },
    },
  ]);
  return loadPopulated(order._id);
}

// ─── Admin (always scoped to the admin's restaurant) ───────────────────────

const STATUS_GROUPS = {
  active: ACTIVE_ORDER_STATUSES,
};

function parseStatusFilter(status) {
  if (!status) return undefined;
  if (STATUS_GROUPS[status]) return { $in: STATUS_GROUPS[status] };
  const list = status.split(',').map((s) => s.trim());
  return { $in: list };
}

async function listForAdmin(restaurantId, { status, search, page, limit }) {
  const filter = { restaurant: restaurantId };
  const statusFilter = parseStatusFilter(status);
  if (statusFilter) filter.status = statusFilter;
  if (search) {
    const or = [{ orderNumber: { $regex: `^${escapeRegex(search.toUpperCase())}` } }];
    const phone = normalizePhone(search);
    if (phone) or.push({ 'contact.phone': phone });
    filter.$or = or;
  }

  const [orders, total, grouped] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(toSkip({ page, limit }))
      .limit(limit)
      .populate(ADMIN_ORDER_POPULATE),
    Order.countDocuments(filter),
    Order.aggregate([
      { $match: { restaurant: new mongoose.Types.ObjectId(String(restaurantId)) } },
      { $group: { _id: '$status', n: { $sum: 1 } } },
    ]),
  ]);

  const n = Object.fromEntries(grouped.map((g) => [g._id, g.n]));
  const counts = {
    pending: n[S.PENDING] || 0,
    accepted: n[S.ACCEPTED] || 0,
    preparing: n[S.PREPARING] || 0,
    ready: (n[S.READY_FOR_PICKUP] || 0) + (n[S.OUT_FOR_DELIVERY] || 0),
    completed: n[S.COMPLETED] || 0,
    cancelled: (n[S.CANCELLED] || 0) + (n[S.REJECTED] || 0),
  };
  return { orders, counts, meta: buildMeta({ page, limit }, total) };
}

async function findForAdmin(restaurantId, orderId) {
  const order = await Order.findOne({ _id: orderId, restaurant: restaurantId });
  if (!order) throw ApiError.notFound('Order not found');
  return order;
}

async function getForAdmin(restaurantId, orderId) {
  const order = await findForAdmin(restaurantId, orderId);
  return loadPopulated(order._id, true);
}

async function accept(admin, restaurantId, orderId, { estimatedReadyMinutes }) {
  const order = await findForAdmin(restaurantId, orderId);
  assertTransition(order, S.ACCEPTED, 'admin');
  const restaurant = await Restaurant.findById(restaurantId).select('fulfillment');
  const minutes = estimatedReadyMinutes || restaurant?.fulfillment?.avgPrepMinutes || 20;
  await applyTransition(order, S.ACCEPTED, admin, {
    note: `Ready in about ${minutes} min`,
    set: { estimatedReadyAt: new Date(Date.now() + minutes * 60 * 1000) },
  });
  return loadPopulated(order._id, true);
}

async function reject(admin, restaurantId, orderId, { reason }) {
  const order = await findForAdmin(restaurantId, orderId);
  assertTransition(order, S.REJECTED, 'admin', { reason });
  await applyTransition(order, S.REJECTED, admin, {
    note: reason,
    set: { rejectionReason: reason },
  });
  return loadPopulated(order._id, true);
}

async function changeStatus(admin, restaurantId, orderId, body) {
  const { status, note, reason, confirmCashReceived } = body;
  const order = await findForAdmin(restaurantId, orderId);
  assertTransition(order, status, 'admin', { reason });

  if (status === S.CANCELLED) {
    await applyTransition(order, S.CANCELLED, admin, {
      note: reason,
      set: { cancellationReason: reason, cancelledBy: 'admin' },
    });
    return loadPopulated(order._id, true);
  }

  if (status === S.COMPLETED) {
    let payment = await Payment.findById(order.payment);
    if (
      payment &&
      payment.status !== P.CONFIRMED &&
      payment.method === M.CASH &&
      confirmCashReceived
    ) {
      payment = await payments.confirmCashOnCompletion({ payment, adminId: admin._id });
    }
    if (!payment || payment.status !== P.CONFIRMED) {
      throw ApiError.unprocessable(
        'PAYMENT_NOT_CONFIRMED',
        payment?.method === M.CASH
          ? 'Confirm that the cash was received before completing the order'
          : 'Confirm the payment before completing the order',
      );
    }
    await applyTransition(order, S.COMPLETED, admin, { note, set: { completedAt: new Date() } });
    // Drives "Popular meals".
    await MenuItem.bulkWrite(
      order.items.map((l) => ({
        updateOne: { filter: { _id: l.menuItem }, update: { $inc: { orderCount: l.quantity } } },
      })),
    );
    return loadPopulated(order._id, true);
  }

  await applyTransition(order, status, admin, { note });
  return loadPopulated(order._id, true);
}

module.exports = {
  createOrder,
  listForCustomer,
  getForCustomer,
  cancelByCustomer,
  submitPaymentReference,
  payInApp,
  rate,
  listForAdmin,
  getForAdmin,
  accept,
  reject,
  changeStatus,
};
