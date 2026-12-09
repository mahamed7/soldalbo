const express = require('express');
const validate = require('../../middleware/validate');
const schemas = require('../../validators/payment.schemas');
const c = require('../../controllers/admin/payments.controller');

// Owner: Main Agent (MA-07). Admin auth + restaurant scope applied at the mount.
// Confirming is a manual check: the app does not verify payments with ZAAD or eDahab.
const router = express.Router();

router.get('/', validate({ query: schemas.listQuery }), c.list);
router.get('/:id', c.get);
router.post('/:id/confirm', validate({ body: schemas.confirm }), c.confirm);
router.post('/:id/reject', validate({ body: schemas.reject }), c.reject);
router.post('/:id/mark-refunded', validate({ body: schemas.markRefunded }), c.markRefunded);

module.exports = router;
