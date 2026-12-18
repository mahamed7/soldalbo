/**
 * Keeps photos in MongoDB. Free hosts empty their disk at every restart, and this way every
 * server that uses the same database shows the same photos.
 */
const crypto = require('crypto');
const ApiError = require('../../utils/ApiError');
const { Image } = require('../../models');
const { sniff } = require('./local.storage');

const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const NAME = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

async function saveImage({ buffer }) {
  const ext = sniff(buffer);
  if (!ext) throw ApiError.badRequest('Only JPEG, PNG or WebP images are allowed');
  const name = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  await Image.create({ name, contentType: TYPES[ext], data: buffer });
  return { url: `/uploads/${name}` };
}

async function remove(url) {
  const name = String(url || '').replace(/^\/uploads\//, '');
  if (NAME.test(name)) await Image.deleteOne({ name });
}

/** GET /uploads/:name, for photos that are not on this server's disk. */
async function serve(req, res, next) {
  try {
    const { name } = req.params;
    const image = NAME.test(name) && (await Image.findOne({ name }));
    if (!image) return next();
    res.set('Cache-Control', 'public, max-age=604800, immutable');
    return res.type(image.contentType).send(image.data);
  } catch (err) {
    return next(err);
  }
}

module.exports = { saveImage, remove, serve };
