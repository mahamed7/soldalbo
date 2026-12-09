const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/respond');
const serialize = require('../../utils/serialize');
const { buildMeta } = require('../../utils/pagination');
const customers = require('../../services/admin/customer.service');

exports.list = asyncHandler(async (req, res) => {
  const { search, page, limit } = req.validQuery;
  const { items, total } = await customers.listCustomers(req.restaurantId, { search, page, limit });
  ok(res, items, buildMeta({ page, limit }, total));
});

exports.get = asyncHandler(async (req, res) => {
  const { customer, stats, orders } = await customers.getCustomer(
    req.restaurantId,
    req.params.customerId,
  );
  ok(res, {
    customer,
    stats,
    orders: orders.map((o) => serialize.order(o, { admin: true, summary: true })),
  });
});
