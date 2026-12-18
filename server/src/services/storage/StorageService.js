/**
 * StorageService interface (MA-08).
 *
 *   saveImage({ buffer, mimetype }) => Promise<{ url }>   url is relative: /uploads/<random>.<ext>
 *   remove(url) => Promise<void>                          ignores urls it does not own
 *
 * STORAGE=database (default) keeps photos in MongoDB, so they survive on hosts without a disk.
 * STORAGE=disk writes them to UPLOAD_DIR.
 */
const env = require('../../config/env');

let instance;

function getStorage() {
  if (!instance) {
    instance = env.STORAGE === 'disk' ? require('./local.storage') : require('./database.storage');
  }
  return instance;
}

// Tests may swap the storage.
function setStorage(storage) {
  instance = storage;
}

module.exports = { getStorage, setStorage };
