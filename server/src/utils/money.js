// All money is integer cents (USD). Never use floats for arithmetic.
function isCents(value) {
  return Number.isInteger(value) && value >= 0;
}

function lineTotal(unitPriceCents, quantity) {
  return unitPriceCents * quantity;
}

function sumCents(values) {
  return values.reduce((acc, v) => acc + v, 0);
}

function formatUsd(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

// Mongoose validator for cents fields.
const centsValidator = {
  validator: (v) => v === undefined || v === null || isCents(v),
  message: '{PATH} must be a whole number of cents',
};

module.exports = { isCents, lineTotal, sumCents, formatUsd, centsValidator };
