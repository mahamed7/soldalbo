const multer = require('multer');
const ApiError = require('../utils/ApiError');

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

// Files are kept in memory; StorageService checks magic bytes and writes them
// with a random name (S-8).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) {
      return cb(ApiError.badRequest('Only JPEG, PNG or WebP images are allowed'));
    }
    cb(null, true);
  },
});

module.exports = { uploadImage: upload.single('image'), MAX_BYTES, ALLOWED };
