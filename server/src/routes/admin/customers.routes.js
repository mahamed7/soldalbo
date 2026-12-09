const express = require('express');
const validate = require('../../middleware/validate');
const { customersQuery } = require('../../validators/admin.misc.schemas');
const c = require('../../controllers/admin/customers.controller');

// Owner: backend-admin subagent (S2-08). Admin auth + restaurant scope applied at the mount; use req.restaurantId.
// Mounted by the Main Agent in routes/admin/index.js at /customers. Add routes here; do not edit the mount file.
const router = express.Router();

router.get('/', validate({ query: customersQuery }), c.list);
router.get('/:customerId', c.get);

module.exports = router;
