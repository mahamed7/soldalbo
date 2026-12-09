// S3-04: admin dashboard aggregations. Every function takes restaurantId (and tz) explicitly.
const mongoose = require('mongoose');
const env = require('../config/env');
const { Order } = require('../models');
const { ORDER_STATUS, PAYMENT_STATUS } = require('../constants');
const { zonedParts } = require('../utils/time');
const { ADMIN_ORDER_POPULATE } = require('../utils/serialize');

const DAY_MS = 24 * 60 * 60 * 1000;

const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));

// Revenue rule: only completed orders whose payment is confirmed.
const revenueExpr = {
  $cond: [
    {
      $and: [
        { $eq: ['$status', ORDER_STATUS.COMPLETED] },
        { $eq: ['$paymentStatus', PAYMENT_STATUS.CONFIRMED] },
      ],
    },
    '$totalCents',
    0,
  ],
};

const countIf = (cond) => ({ $sum: { $cond: [cond, 1, 0] } });

/** 'YYYY-MM-DD' shifted by a whole number of days (calendar arithmetic, no zone involved). */
function shiftDate(ymd, deltaDays) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
}

/**
 * Orders placed today (restaurant-local day) at this restaurant.
 * → { totalOrders, revenueCents, pending, completed, cancelledOrRejected }
 */
async function todayStats(restaurantId, tz = env.RESTAURANT_TIMEZONE, now = new Date()) {
  const today = zonedParts(now, tz).date;
  const [row] = await Order.aggregate([
    // The index { restaurant, createdAt } narrows to the last two days; the local date decides.
    {
      $match: {
        restaurant: toObjectId(restaurantId),
        createdAt: { $gte: new Date(now.getTime() - 2 * DAY_MS) },
      },
    },
    {
      $addFields: {
        localDate: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } },
      },
    },
    { $match: { localDate: today } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        revenueCents: { $sum: revenueExpr },
        pending: countIf({ $eq: ['$status', ORDER_STATUS.PENDING] }),
        completed: countIf({ $eq: ['$status', ORDER_STATUS.COMPLETED] }),
        cancelledOrRejected: countIf({
          $in: ['$status', [ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED]],
        }),
      },
    },
  ]);

  return {
    totalOrders: row?.totalOrders || 0,
    revenueCents: row?.revenueCents || 0,
    pending: row?.pending || 0,
    completed: row?.completed || 0,
    cancelledOrRejected: row?.cancelledOrRejected || 0,
  };
}

/**
 * One entry per local day for the last `days` days (today included), oldest first, zero-filled.
 * orders = orders placed that day; revenueCents = completed + confirmed orders placed that day.
 * → [{ date: 'YYYY-MM-DD', orders, revenueCents }]
 */
async function salesByDay(restaurantId, days = 7, tz = env.RESTAURANT_TIMEZONE, now = new Date()) {
  const today = zonedParts(now, tz).date;
  const dates = [];
  for (let i = days - 1; i >= 0; i -= 1) dates.push(shiftDate(today, -i));

  const rows = await Order.aggregate([
    {
      $match: {
        restaurant: toObjectId(restaurantId),
        createdAt: { $gte: new Date(now.getTime() - (days + 1) * DAY_MS) },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } },
        orders: { $sum: 1 },
        revenueCents: { $sum: revenueExpr },
      },
    },
  ]);

  const byDate = new Map(rows.map((r) => [r._id, r]));
  return dates.map((date) => ({
    date,
    orders: byDate.get(date)?.orders || 0,
    revenueCents: byDate.get(date)?.revenueCents || 0,
  }));
}

/** Newest orders, populated for serialize.order(o, { admin: true, summary: true }). */
async function recentOrders(restaurantId, limit = 5) {
  return Order.find({ restaurant: restaurantId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .populate(ADMIN_ORDER_POPULATE)
    .lean();
}

module.exports = { todayStats, salesByDay, recentOrders, shiftDate };
