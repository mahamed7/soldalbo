const express = require('express');
const { uploadImage } = require('../../middleware/upload');
const c = require('../../controllers/admin/upload.controller');

// Owner: backend-admin subagent (S2-05). Admin auth + restaurant scope applied at the mount.
// Mounted by the Main Agent in routes/admin/index.js at /uploads. Add routes here; do not edit the mount file.
const router = express.Router();

// multipart/form-data, field "image": JPEG, PNG or WebP, at most 3 MB.
router.post('/', uploadImage, c.upload);

module.exports = router;
