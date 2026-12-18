const express = require('express');
const { dbIsUp } = require('../config/db');
const { ok } = require('../utils/respond');
const authenticate = require('../middleware/authenticate');
const requireRole = require('../middleware/requireRole');
const requireDb = require('../middleware/requireDb');

const router = express.Router();
const customerOnly = [authenticate, requireRole('customer')];

router.get('/health', (_req, res) => {
  const up = dbIsUp();
  ok(res, { status: up ? 'ok' : 'degraded', db: up ? 'up' : 'down' }, undefined, up ? 200 : 503);
});

router.use(requireDb);
router.use('/auth', require('./auth.routes'));
router.use('/webhooks', require('./webhook.routes'));
router.use('/me', customerOnly, require('./profile.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/orders', customerOnly, require('./order.routes'));
router.use('/admin', require('./admin'));
router.use('/', require('./catalog.routes'));

module.exports = router;
