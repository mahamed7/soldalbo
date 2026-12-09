const express = require('express');
const validate = require('../middleware/validate');
const schemas = require('../validators/profile.schemas');
const c = require('../controllers/profile.controller');

// Owner: backend-catalog subagent (S2-03). Customer auth is applied at the mount. Paths: / (PATCH = /me), /password, /addresses*
// Mounted by the Main Agent in routes/index.js at /me. Add routes here; do not edit the mount file.
const router = express.Router();
const byAddressId = validate({ params: schemas.addressParam });

router.patch('/', validate({ body: schemas.updateProfile }), c.updateProfile);
router.patch('/password', validate({ body: schemas.changePassword }), c.changePassword);

router.get('/addresses', c.listAddresses);
router.post('/addresses', validate({ body: schemas.createAddress }), c.createAddress);
router.patch(
  '/addresses/:addressId',
  byAddressId,
  validate({ body: schemas.updateAddress }),
  c.updateAddress,
);
router.delete('/addresses/:addressId', byAddressId, c.deleteAddress);

module.exports = router;
