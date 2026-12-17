const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');
const serialize = require('../utils/serialize');
const schemas = require('../validators/order.schemas');
const orders = require('../services/order.service');

exports.create = asyncHandler(async (req, res) => {
  const key = schemas.idempotencyKey.parse(req.get('Idempotency-Key'));
  const { order, replay } = await orders.createOrder(req.user, req.body, key);
  (replay ? ok : created)(res, serialize.order(order));
});

exports.list = asyncHandler(async (req, res) => {
  const { orders: list, meta } = await orders.listForCustomer(req.user._id, req.query);
  ok(
    res,
    list.map((o) => serialize.order(o, { summary: true })),
    meta,
  );
});

exports.get = asyncHandler(async (req, res) => {
  ok(res, serialize.order(await orders.getForCustomer(req.user._id, req.params.id)));
});

exports.cancel = asyncHandler(async (req, res) => {
  ok(res, serialize.order(await orders.cancelByCustomer(req.user, req.params.id, req.body.reason)));
});

exports.paymentReference = asyncHandler(async (req, res) => {
  ok(res, serialize.order(await orders.submitPaymentReference(req.user, req.params.id, req.body)));
});

exports.pay = asyncHandler(async (req, res) => {
  ok(res, serialize.order(await orders.payInApp(req.user, req.params.id, req.body)));
});

exports.rate = asyncHandler(async (req, res) => {
  ok(res, serialize.order(await orders.rate(req.user, req.params.id, req.body.rating)));
});
