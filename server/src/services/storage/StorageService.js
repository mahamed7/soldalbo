/**
 * StorageService interface (MA-08).
 *
 *   saveImage({ buffer, mimetype }) => Promise<{ url }>   url is relative: /uploads/<random>.<ext>
 *   remove(url) => Promise<void>                          ignores urls it does not own
 *
 * Development and the defense demo use local disk. For hosting, the owner may add a cloud
 * adapter with the same two functions; its credentials come from env, never from code.
 */
let instance;

function getStorage() {
  if (!instance) instance = require('./local.storage');
  return instance;
}

// Tests may swap the storage.
function setStorage(storage) {
  instance = storage;
}

module.exports = { getStorage, setStorage };
