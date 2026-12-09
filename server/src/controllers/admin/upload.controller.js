const asyncHandler = require('../../utils/asyncHandler');
const ApiError = require('../../utils/ApiError');
const { created } = require('../../utils/respond');
const { getStorage } = require('../../services/storage/StorageService');

// After the uploadImage middleware: req.file = { buffer, mimetype, ... } (memory storage).
// StorageService checks the magic bytes and stores the file under a random name (S-8).
exports.upload = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('Choose an image to upload', [
      { path: 'image', message: 'Image is required' },
    ]);
  }
  const { url } = await getStorage().saveImage({
    buffer: req.file.buffer,
    mimetype: req.file.mimetype,
  });
  created(res, { url });
});
