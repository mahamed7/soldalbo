// Somaliland phones are stored E.164: +252 followed by 8–9 digits.
const E164_SOMALILAND = /^\+252\d{8,9}$/;

/**
 * Accepts "063 4000001", "634000001", "252634000001" or "+252634000001".
 * Returns "+252634000001", or null when it cannot be normalized.
 */
function normalizePhone(input) {
  if (typeof input !== 'string') return null;
  let digits = input.replace(/[\s\-().]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith('252')) digits = digits.slice(3);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  const phone = `+252${digits}`;
  return E164_SOMALILAND.test(phone) ? phone : null;
}

function isValidPhone(phone) {
  return E164_SOMALILAND.test(phone);
}

function looksLikeEmail(identifier) {
  return typeof identifier === 'string' && identifier.includes('@');
}

module.exports = { E164_SOMALILAND, normalizePhone, isValidPhone, looksLikeEmail };
