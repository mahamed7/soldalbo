const express = require('express');
const validate = require('../../middleware/validate');
const s = require('../../validators/admin.misc.schemas');
const c = require('../../controllers/admin/profile.controller');

// Owner: backend-admin subagent (S2-09). Admin auth + restaurant scope applied at the mount.
// Mounted by the Main Agent in routes/admin/index.js at /profile. Add routes here; do not edit the mount file.
const router = express.Router();

router.get('/', c.get);
router.patch('/', validate({ body: s.updateProfile }), c.update);
router.patch('/password', validate({ body: s.changePassword }), c.changePassword);

module.exports = router;
