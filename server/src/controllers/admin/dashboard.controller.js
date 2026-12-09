const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/respond');
const serialize = require('../../utils/serialize');
const dashboard = require('../../services/admin/dashboard.service');

exports.get = asyncHandler(async (req, res) => {
  const { today, salesByDay, recentOrders } = await dashboard.getDashboard(
    req.restaurantId,
    req.validQuery,
  );
  ok(res, {
    today,
    salesByDay,
    recentOrders: recentOrders.map((o) => serialize.order(o, { admin: true, summary: true })),
  });
});
