/**
 * In-app notifications for order and payment changes.
 *
 * Writing one never slows down or breaks the action that caused it: the caller does not wait, and
 * a failure is only logged. The app polls GET /notifications and shows new ones on the phone.
 */
const env = require('../config/env');
const { Notification, Order } = require('../models');
const { ORDER_STATUS: S, PAYMENT_STATUS: P, PAYMENT_METHODS: M } = require('../constants');

const money = (cents) => `$${(cents / 100).toFixed(2)}`;

/** What the customer is told when the restaurant moves their order. */
function customerText(order, status, note) {
  const name = order.restaurant?.name || 'The restaurant';
  const num = order.orderNumber;
  switch (status) {
    case S.ACCEPTED:
      return ['Order accepted', `${name} accepted order ${num}.${note ? ` ${note}.` : ''}`];
    case S.PREPARING:
      return ['Being prepared', `${name} is preparing order ${num}.`];
    case S.READY_FOR_PICKUP:
      return ['Ready for pickup', `Order ${num} is ready. Collect it at ${name}.`];
    case S.OUT_FOR_DELIVERY:
      return ['On the way', `Order ${num} is out for delivery.`];
    case S.COMPLETED:
      return ['Order completed', `Enjoy your meal! You can now rate order ${num}.`];
    case S.REJECTED:
      return [
        'Order not accepted',
        `${name} could not take order ${num}${note ? `: ${note}` : '.'}`,
      ];
    case S.CANCELLED:
      return ['Order cancelled', `${name} cancelled order ${num}${note ? `: ${note}` : '.'}`];
    default:
      return null;
  }
}

async function save(docs) {
  if (docs.length) await Notification.insertMany(docs);
}

function later(work) {
  work().catch((err) => {
    if (!env.isTest) console.error('[notifications]', err.message);
  });
}

/** A customer placed an order: tell the restaurant. */
function orderPlaced(order) {
  later(() =>
    save([
      {
        audience: 'restaurant',
        restaurant: order.restaurant._id || order.restaurant,
        type: 'order_new',
        title: 'New order',
        body: `${order.orderNumber} · ${money(order.totalCents)} · ${
          order.fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup'
        }`,
        order: order._id,
        orderNumber: order.orderNumber,
      },
    ]),
  );
}

/** The order moved to `status`. byRole says who moved it; the other side is told. */
function orderChanged(order, status, byRole, note) {
  later(async () => {
    const full = await Order.findById(order._id)
      .select('orderNumber customer restaurant')
      .populate('restaurant', 'name')
      .lean();
    if (!full) return;
    const base = { order: full._id, orderNumber: full.orderNumber };
    if (byRole === 'customer') {
      if (status !== S.CANCELLED) return;
      await save([
        {
          ...base,
          audience: 'restaurant',
          restaurant: full.restaurant._id,
          type: 'order_cancelled',
          title: 'Order cancelled by the customer',
          body: `${full.orderNumber}${note ? `: ${note}` : ''}`,
        },
      ]);
      return;
    }
    const text = customerText(full, status, note);
    if (!text) return;
    await save([
      {
        ...base,
        audience: 'customer',
        user: full.customer,
        type: `order_${status}`,
        title: text[0],
        body: text[1],
      },
    ]);
  });
}

/** A payment changed. Called by payment.service for every change. */
function paymentChanged(payment) {
  later(async () => {
    const order = await Order.findById(payment.order).select('orderNumber').lean();
    if (!order) return;
    const num = order.orderNumber;
    const base = { order: payment.order, orderNumber: num, payment: payment._id };
    const toCustomer = (type, title, body) => ({
      ...base,
      audience: 'customer',
      user: payment.customer,
      type,
      title,
      body,
    });
    const toRestaurant = (type, title, body) => ({
      ...base,
      audience: 'restaurant',
      restaurant: payment.restaurant,
      type,
      title,
      body,
    });
    const amount = money(payment.amountCents);
    const inApp = payment.provider === 'sifalopay';
    const docs = [];
    switch (payment.status) {
      case P.SUBMITTED:
        docs.push(
          toRestaurant(
            'payment_to_check',
            'Payment to check',
            inApp
              ? `SifaloPay could not confirm ${amount} for ${num}. Check it in the SifaloPay portal.`
              : `The customer sent a payment reference for ${num} (${amount}).`,
          ),
        );
        break;
      case P.CONFIRMED:
        // Cash is confirmed when the order is handed over; "Order completed" already says it.
        if (payment.method === M.CASH) break;
        docs.push(
          toCustomer(
            'payment_confirmed',
            'Payment received',
            `We received ${amount} for order ${num}.`,
          ),
        );
        if (inApp)
          docs.push(
            toRestaurant('payment_confirmed', 'Paid in the app', `${num} was paid ${amount}.`),
          );
        break;
      case P.REJECTED:
        docs.push(
          toCustomer(
            'payment_rejected',
            'Payment not accepted',
            `${payment.rejectionReason || 'Your payment for order ' + num + ' was not accepted.'} You can try again.`,
          ),
        );
        break;
      case P.REFUNDED:
        docs.push(
          toCustomer('payment_refunded', 'Refunded', `${amount} for order ${num} was refunded.`),
        );
        break;
      default:
    }
    await save(docs);
  });
}

/** Whose notifications a signed-in user sees. */
function scopeFor(user) {
  return user.role === 'admin'
    ? { audience: 'restaurant', restaurant: user.restaurant }
    : { audience: 'customer', user: user._id };
}

async function list(user, { limit = 30 } = {}) {
  const scope = scopeFor(user);
  const [items, unread] = await Promise.all([
    Notification.find(scope).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ ...scope, readAt: null }),
  ]);
  return { items, unread };
}

/** Marks the given ids read, or all of them when no ids are given. */
async function markRead(user, ids) {
  const scope = scopeFor(user);
  const filter = { ...scope, readAt: null };
  if (ids?.length) filter._id = { $in: ids };
  await Notification.updateMany(filter, { $set: { readAt: new Date() } });
  return { unread: await Notification.countDocuments({ ...scope, readAt: null }) };
}

module.exports = { orderPlaced, orderChanged, paymentChanged, list, markRead };
