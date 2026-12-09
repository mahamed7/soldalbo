const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');

const ROOT = path.resolve(env.UPLOAD_DIR);

// S-8: the real type comes from the file's first bytes, not the name or header.
function sniff(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png';
  }
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}

async function saveImage({ buffer }) {
  const ext = sniff(buffer);
  if (!ext) throw ApiError.badRequest('Only JPEG, PNG or WebP images are allowed');
  await fs.mkdir(ROOT, { recursive: true });
  const name = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  await fs.writeFile(path.join(ROOT, name), buffer, { flag: 'wx' });
  return { url: `/uploads/${name}` };
}

async function remove(url) {
  const m = /^\/uploads\/([a-f0-9]{32}\.(jpg|png|webp))$/.exec(url || '');
  if (!m) return; // not ours, or unsafe: never touch it
  await fs.unlink(path.join(ROOT, m[1])).catch(() => {});
}

module.exports = { saveImage, remove, sniff };
