// S2-07: admin dashboard. Aggregations live in queries/dashboard.queries.js.
const env = require('../../config/env');
const dashboard = require('../../queries/dashboard.queries');

const RECENT_ORDERS = 5;

/** → { today, salesByDay, recentOrders } (orders are raw, populated; the controller serializes). */
async function getDashboard(restaurantId, { days = 7 } = {}, now = new Date()) {
  const tz = env.RESTAURANT_TIMEZONE;
  const [today, salesByDay, recentOrders] = await Promise.all([
    dashboard.todayStats(restaurantId, tz, now),
    dashboard.salesByDay(restaurantId, days, tz, now),
    dashboard.recentOrders(restaurantId, RECENT_ORDERS),
  ]);
  return { today, salesByDay, recentOrders };
}

module.exports = { getDashboard };
