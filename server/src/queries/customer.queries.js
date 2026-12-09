// S3-05: customers of one restaurant (decision D-12: an admin only sees people who ordered there).
// paymentHistory is owned by the Main Agent (payments) and is not in this module.
const mongoose = require('mongoose');
const { Order, User } = require('../models');
const { ORDER_STATUS } = require('../constants');
const { normalizePhone } = require('../utils/phone');
const { ADMIN_ORDER_POPULATE } = require('../utils/serialize');

const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// totalSpentCents counts completed orders only.
const statsGroup = {
  _id: '$customer',
  orderCount: { $sum: 1 },
  totalSpentCents: {
    $sum: { $cond: [{ $eq: ['$status', ORDER_STATUS.COMPLETED] }, '$totalCents', 0] },
  },
  lastOrderAt: { $max: '$createdAt' },
};

function shapeRow(row) {
  return {
    customer: {
      id: row.customer._id.toString(),
      name: row.customer.name,
      phone: row.customer.phone,
      email: row.customer.email || undefined,
    },
    orderCount: row.orderCount,
    totalSpentCents: row.totalSpentCents,
    lastOrderAt: row.lastOrderAt,
  };
}

function searchMatch(search) {
  const re = new RegExp(escapeRegex(search), 'i');
  const or = [{ 'customer.name': re }, { 'customer.phone': re }];
  const phone = normalizePhone(search);
  if (phone) or.push({ 'customer.phone': phone });
  return { $or: or };
}

/**
 * Customers with at least one order at this restaurant, most recent order first.
 * search matches name or phone. → { items: [{ customer, orderCount, totalSpentCents, lastOrderAt }], total }
 */
async function restaurantCustomers(restaurantId, { search, page = 1, limit = 20 } = {}) {
  const pipeline = [
    { $match: { restaurant: toObjectId(restaurantId) } },
    { $group: statsGroup },
    {
      $lookup: {
        from: User.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'customer',
      },
    },
    { $unwind: '$customer' },
    {
      $project: {
        orderCount: 1,
        totalSpentCents: 1,
        lastOrderAt: 1,
        'customer._id': 1,
        'customer.name': 1,
        'customer.phone': 1,
        'customer.email': 1,
      },
    },
  ];
  if (search) pipeline.push({ $match: searchMatch(search) });
  pipeline.push(
    { $sort: { lastOrderAt: -1, _id: 1 } },
    {
      $facet: {
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        total: [{ $count: 'n' }],
      },
    },
  );

  const [result] = await Order.aggregate(pipeline);
  return { items: result.items.map(shapeRow), total: result.total[0]?.n || 0 };
}

/** { orderCount, totalSpentCents, lastOrderAt } for one customer here, or null if none. */
async function customerStatsForRestaurant(restaurantId, customerId) {
  const [row] = await Order.aggregate([
    { $match: { restaurant: toObjectId(restaurantId), customer: toObjectId(customerId) } },
    { $group: statsGroup },
  ]);
  if (!row) return null;
  return {
    orderCount: row.orderCount,
    totalSpentCents: row.totalSpentCents,
    lastOrderAt: row.lastOrderAt,
  };
}

/** This restaurant's orders for one customer, newest first, populated for serialize.order. */
async function customerHistoryForRestaurant(restaurantId, customerId, { limit = 50 } = {}) {
  return Order.find({ restaurant: restaurantId, customer: customerId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .populate(ADMIN_ORDER_POPULATE)
    .lean();
}

module.exports = {
  restaurantCustomers,
  customerStatsForRestaurant,
  customerHistoryForRestaurant,
};
