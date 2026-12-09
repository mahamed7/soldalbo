const express = require('express');
const validate = require('../../middleware/validate');
const s = require('../../validators/admin.restaurant.schemas');
const c = require('../../controllers/admin/restaurant.controller');

// Owner: backend-admin subagent (S2-06). Admin auth + restaurant scope applied at the mount; use req.restaurantId.
// Mounted by the Main Agent in routes/admin/index.js at /restaurant. Add routes here; do not edit the mount file.
const router = express.Router();

router.get('/', c.get);
router.patch('/', validate({ body: s.updateRestaurant }), c.update);
router.patch('/availability', validate({ body: s.availability }), c.setAvailability);
router.patch('/fulfillment', validate({ body: s.fulfillment }), c.updateFulfillment);
router.patch('/payment-methods', validate({ body: s.paymentMethods }), c.updatePaymentMethods);

module.exports = router;
