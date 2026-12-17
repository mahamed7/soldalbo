const express = require('express');
const validate = require('../middleware/validate');
const schemas = require('../validators/order.schemas');
const { payLimiter } = require('../middleware/rateLimits');
const c = require('../controllers/order.controller');

// Owner: Main Agent (MA-06/07). Mounted at /orders; customer auth applied at the mount.
const router = express.Router();

router.post('/', validate({ body: schemas.createOrder }), c.create);
router.get('/', validate({ query: schemas.customerListQuery }), c.list);
router.get('/:id', c.get);
router.post('/:id/cancel', validate({ body: schemas.cancel }), c.cancel);
router.post(
  '/:id/payment-reference',
  validate({ body: schemas.paymentReference }),
  c.paymentReference,
);
router.post('/:id/pay', payLimiter, validate({ body: schemas.pay }), c.pay);
router.post('/:id/rating', validate({ body: schemas.rating }), c.rate);

module.exports = router;
