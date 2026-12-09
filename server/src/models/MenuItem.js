const mongoose = require('mongoose');
const { centsValidator } = require('../utils/money');
const toJSON = require('./plugins/toJSON');

const menuItemSchema = new mongoose.Schema(
  {
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    // Must exist in restaurant.menuCategories (checked in the menu service).
    categoryId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    priceCents: { type: Number, required: true, min: 10, max: 100000, validate: centsValidator },
    compareAtPriceCents: {
      type: Number,
      validate: [
        centsValidator,
        {
          validator: function aboveprice(v) {
            return v === undefined || v === null || v > this.priceCents;
          },
          message: 'Compare-at price must be higher than the price',
        },
      ],
    },
    imageUrl: { type: String, default: '' },
    isAvailable: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    orderCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

menuItemSchema.index({ restaurant: 1, categoryId: 1, sortOrder: 1 });
menuItemSchema.index({ restaurant: 1, isDeleted: 1, isAvailable: 1 });
menuItemSchema.index({ orderCount: -1 });
menuItemSchema.index({ name: 'text', description: 'text' });

menuItemSchema.plugin(toJSON);

module.exports = mongoose.model('MenuItem', menuItemSchema);
