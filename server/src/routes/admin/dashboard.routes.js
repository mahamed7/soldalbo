const express = require('express');
const validate = require('../../middleware/validate');
const { dashboardQuery } = require('../../validators/admin.misc.schemas');
const c = require('../../controllers/admin/dashboard.controller');

// Owner: backend-admin subagent (S2-07). Admin auth + restaurant scope applied at the mount; use req.restaurantId.
// Mounted by the Main Agent in routes/admin/index.js at /dashboard. Add routes here; do not edit the mount file.
const router = express.Router();

router.get('/', validate({ query: dashboardQuery }), c.get);

module.exports = router;
