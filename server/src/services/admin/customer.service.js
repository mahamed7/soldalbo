// S2-08: customers who ordered from the admin's restaurant (D-12). Queries: customer.queries.js.
const ApiError = require('../../utils/ApiError');
const { objectId } = require('../../validators/common');
const { ROLES } = require('../../constants');
const { User } = require('../../models');
const customers = require('../../queries/customer.queries');

const HISTORY_LIMIT = 50;

async function listCustomers(restaurantId, { search, page, limit }) {
  return customers.restaurantCustomers(restaurantId, { search, page, limit });
}

/**
 * → { customer, stats, orders } — orders are this restaurant's only (raw, populated).
 * A customer who never ordered here is 404, as is a malformed id.
 */
async function getCustomer(restaurantId, customerId) {
  if (!objectId.safeParse(customerId).success) throw ApiError.notFound('Customer not found');

  const stats = await customers.customerStatsForRestaurant(restaurantId, customerId);
  if (!stats) throw ApiError.notFound('Customer not found');

  const user = await User.findOne({ _id: customerId, role: ROLES.CUSTOMER })
    .select('name phone email')
    .lean();
  if (!user) throw ApiError.notFound('Customer not found');

  const orders = await customers.customerHistoryForRestaurant(restaurantId, customerId, {
    limit: HISTORY_LIMIT,
  });

  return {
    customer: {
      id: user._id.toString(),
      name: user.name,
      phone: user.phone,
      email: user.email || undefined,
    },
    stats,
    orders,
  };
}

module.exports = { HISTORY_LIMIT, listCustomers, getCustomer };
