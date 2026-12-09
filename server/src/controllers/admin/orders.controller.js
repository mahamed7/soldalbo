const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/respond');
const serialize = require('../../utils/serialize');
const orders = require('../../services/order.service');

const out = (o) => serialize.order(o, { admin: true });

// Response: data { orders, counts } + meta (pagination).
exports.list = asyncHandler(async (req, res) => {
  const { orders: list, counts, meta } = await orders.listForAdmin(req.restaurantId, req.query);
  ok(
    res,
    { orders: list.map((o) => serialize.order(o, { admin: true, summary: true })), counts },
    meta,
  );
});

exports.get = asyncHandler(async (req, res) => {
  ok(res, out(await orders.getForAdmin(req.restaurantId, req.params.id)));
});

exports.accept = asyncHandler(async (req, res) => {
  ok(res, out(await orders.accept(req.user, req.restaurantId, req.params.id, req.body)));
});

exports.reject = asyncHandler(async (req, res) => {
  ok(res, out(await orders.reject(req.user, req.restaurantId, req.params.id, req.body)));
});

exports.changeStatus = asyncHandler(async (req, res) => {
  ok(res, out(await orders.changeStatus(req.user, req.restaurantId, req.params.id, req.body)));
});
