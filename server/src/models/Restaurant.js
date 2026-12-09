const mongoose = require('mongoose');
const { CUISINE_KEYS } = require('../constants');
const { E164_SOMALILAND } = require('../utils/phone');
const { HHMM } = require('../utils/time');
const { centsValidator } = require('../utils/money');
const toJSON = require('./plugins/toJSON');

const int = (extra = {}) => ({ type: Number, validate: centsValidator, ...extra });

const openingHourSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    open: { type: String, match: HHMM, default: '08:00' },
    close: { type: String, match: HHMM, default: '22:00' },
    closed: { type: Boolean, default: false },
  },
  { _id: false },
);

const walletSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    // The PUBLIC number customers send money to. Not an API credential.
    merchantNumber: { type: String, trim: true, maxlength: 20 },
  },
  { _id: false },
);

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
  sortOrder: { type: Number, default: 0 },
});

const restaurantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    coverImageUrl: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    cuisines: {
      type: [{ type: String, enum: CUISINE_KEYS }],
      validate: { validator: (v) => v.length >= 1 && v.length <= 3, message: '1–3 cuisines' },
    },
    phone: { type: String, required: true, match: E164_SOMALILAND },
    email: { type: String, lowercase: true, trim: true },
    address: {
      city: { type: String, default: 'Borama', trim: true },
      district: { type: String, trim: true },
      street: { type: String, trim: true },
      landmark: { type: String, trim: true },
    },
    openingHours: {
      type: [openingHourSchema],
      validate: [
        {
          validator: (v) => v.length === 7 && new Set(v.map((h) => h.day)).size === 7,
          message: 'Opening hours need one entry for each day (0–6)',
        },
      ],
    },
    isAcceptingOrders: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    fulfillment: {
      pickupEnabled: { type: Boolean, default: true },
      deliveryEnabled: { type: Boolean, default: true },
      deliveryFeeCents: int({ default: 100 }),
      minOrderCents: int({ default: 0 }),
      deliveryAreaNote: { type: String, trim: true, maxlength: 200 },
      avgPrepMinutes: { type: Number, min: 5, max: 120, default: 20 },
    },
    paymentMethods: {
      zaad: { type: walletSchema, default: () => ({}) },
      edahab: { type: walletSchema, default: () => ({}) },
      cash: { enabled: { type: Boolean, default: true } },
    },
    menuCategories: {
      type: [categorySchema],
      validate: [
        { validator: (v) => v.length <= 20, message: 'At most 20 categories' },
        {
          validator: (v) => new Set(v.map((c) => c.name.toLowerCase())).size === v.length,
          message: 'Category names must be unique',
        },
      ],
    },
    rating: {
      average: { type: Number, min: 0, max: 5, default: 0 },
      count: { type: Number, min: 0, default: 0 },
    },
  },
  { timestamps: true },
);

restaurantSchema.index({ slug: 1 }, { unique: true });
restaurantSchema.index({ isActive: 1, isFeatured: 1 });
restaurantSchema.index({ cuisines: 1 });
restaurantSchema.index({ name: 'text', description: 'text' });

restaurantSchema.pre('validate', function checkRules(next) {
  const f = this.fulfillment || {};
  if (!f.pickupEnabled && !f.deliveryEnabled) {
    this.invalidate('fulfillment', 'Enable pickup, delivery or both');
  }
  const pm = this.paymentMethods || {};
  for (const method of ['zaad', 'edahab']) {
    if (pm[method] && pm[method].enabled && !pm[method].merchantNumber) {
      this.invalidate(
        `paymentMethods.${method}.merchantNumber`,
        'Merchant number is required when enabled',
      );
    }
  }
  if (!(pm.zaad?.enabled || pm.edahab?.enabled || pm.cash?.enabled)) {
    this.invalidate('paymentMethods', 'Enable at least one payment method');
  }
  next();
});

restaurantSchema.plugin(toJSON);

module.exports = mongoose.model('Restaurant', restaurantSchema);
