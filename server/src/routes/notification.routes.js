const express = require('express');
const { z } = require('zod');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/respond');
const { objectId } = require('../validators/common');
const notifications = require('../services/notification.service');

// Customers see their own notifications; an admin sees their restaurant's.
const router = express.Router();
router.use(authenticate);

const shape = (n) => ({
  id: String(n._id),
  type: n.type,
  title: n.title,
  body: n.body,
  orderId: n.order ? String(n.order) : undefined,
  orderNumber: n.orderNumber || undefined,
  paymentId: n.payment ? String(n.payment) : undefined,
  read: Boolean(n.readAt),
  createdAt: n.createdAt,
});

router.get(
  '/',
  validate({ query: z.object({ limit: z.coerce.number().int().min(1).max(50).default(30) }) }),
  asyncHandler(async (req, res) => {
    const { items, unread } = await notifications.list(req.user, req.query);
    ok(res, { notifications: items.map(shape), unread });
  }),
);

router.post(
  '/read',
  validate({ body: z.object({ ids: z.array(objectId).max(100).optional() }) }),
  asyncHandler(async (req, res) => {
    ok(res, await notifications.markRead(req.user, req.body.ids));
  }),
);

module.exports = router;
