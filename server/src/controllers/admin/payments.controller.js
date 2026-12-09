const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/respond');
const { toSkip, buildMeta } = require('../../utils/pagination');
const serialize = require('../../utils/serialize');
const { Payment } = require('../../models');
const payments = require('../../services/payment/payment.service');

const ORDER_SELECT = 'orderNumber status totalCents fulfillmentType customer createdAt';
const POPULATE = {
  path: 'order',
  select: ORDER_SELECT,
  populate: { path: 'customer', select: 'name phone' },
};

function withOrder(p) {
  const out = serialize.payment(p, { admin: true });
  const o = p.order;
  if (o && o._id) {
    out.order = {
      id: String(o._id),
      orderNumber: o.orderNumber,
      status: o.status,
      totalCents: o.totalCents,
      fulfillmentType: o.fulfillmentType,
      customer: o.customer?._id
        ? { id: String(o.customer._id), name: o.customer.name, phone: o.customer.phone }
        : undefined,
    };
  }
  return out;
}

async function load(id) {
  return Payment.findById(id).populate(POPULATE);
}

exports.list = asyncHandler(async (req, res) => {
  const { status, method, from, to, page, limit } = req.query;
  const filter = { restaurant: req.restaurantId };
  if (status) filter.status = status;
  if (method) filter.method = method;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) filter.createdAt.$lte = to;
  }
  // Newest submissions first: those are the ones waiting for the admin.
  const [list, total] = await Promise.all([
    Payment.find(filter)
      .sort({ submittedAt: -1, createdAt: -1 })
      .skip(toSkip({ page, limit }))
      .limit(limit)
      .populate(POPULATE),
    Payment.countDocuments(filter),
  ]);
  ok(res, list.map(withOrder), buildMeta({ page, limit }, total));
});

exports.get = asyncHandler(async (req, res) => {
  const p = await payments.findForRestaurant(req.params.id, req.restaurantId);
  ok(res, withOrder(await load(p._id)));
});

exports.confirm = asyncHandler(async (req, res) => {
  const p = await payments.confirm({
    paymentId: req.params.id,
    restaurantId: req.restaurantId,
    adminId: req.user._id,
    note: req.body.note,
  });
  ok(res, withOrder(await load(p._id)));
});

exports.reject = asyncHandler(async (req, res) => {
  const p = await payments.reject({
    paymentId: req.params.id,
    restaurantId: req.restaurantId,
    adminId: req.user._id,
    reason: req.body.reason,
  });
  ok(res, withOrder(await load(p._id)));
});

exports.markRefunded = asyncHandler(async (req, res) => {
  const p = await payments.markRefunded({
    paymentId: req.params.id,
    restaurantId: req.restaurantId,
    adminId: req.user._id,
    note: req.body.note,
  });
  ok(res, withOrder(await load(p._id)));
});
