const express = require('express');
const validate = require('../../middleware/validate');
const schemas = require('../../validators/order.schemas');
const c = require('../../controllers/admin/orders.controller');

// Owner: Main Agent (MA-06). Admin auth + restaurant scope applied at the mount.
const router = express.Router();

router.get('/', validate({ query: schemas.adminListQuery }), c.list);
router.get('/:id', c.get);
router.post('/:id/accept', validate({ body: schemas.accept }), c.accept);
router.post('/:id/reject', validate({ body: schemas.reject }), c.reject);
router.patch('/:id/status', validate({ body: schemas.changeStatus }), c.changeStatus);

module.exports = router;
