const mongoose = require('mongoose');
const {
  ORDER_STATUS,
  ORDER_STATUS_VALUES,
  FULFILLMENT_TYPES,
  FULFILLMENT_TYPE_VALUES,
  PAYMENT_METHOD_VALUES,
  PAYMENT_STATUS,
  PAYMENT_STATUS_VALUES,
  ROLE_VALUES,
} = require('../constants');
const { E164_SOMALILAND } = require('../utils/phone');
const { centsValidator } = require('../utils/money');
const toJSON = require('./plugins/toJSON');

const cents = (extra = {}) => ({ type: Number, validate: centsValidator, ...extra });

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    unitPriceCents: cents({ required: true }),
    quantity: { type: Number, required: true, min: 1, max: 50 },
    specialInstructions: { type: String, trim: true, maxlength: 200, default: '' },
    lineTotalCents: cents({ required: true }),
  },
  { _id: false },
);

const addressSnapshotSchema = new mongoose.Schema(
  {
    label: String,
    city: String,
    district: String,
    street: String,
    landmark: String,
    notes: String,
  },
  { _id: false },
);

const statusEntrySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUS_VALUES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    byRole: { type: String, enum: [...ROLE_VALUES, 'system'] },
    note: { type: String, maxlength: 300 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    idempotencyKey: { type: String, required: true, minlength: 8, maxlength: 64 },
    items: {
      type: [orderItemSchema],
      validate: { validator: (v) => v.length >= 1 && v.length <= 30, message: '1–30 items' },
    },
    subtotalCents: cents({ required: true }),
    deliveryFeeCents: cents({ default: 0 }),
    totalCents: cents({ required: true }),
    fulfillmentType: { type: String, enum: FULFILLMENT_TYPE_VALUES, required: true },
    deliveryAddress: { type: addressSnapshotSchema },
    contact: {
      name: { type: String, required: true, trim: true, maxlength: 60 },
      phone: { type: String, required: true, match: E164_SOMALILAND },
    },
    customerNote: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ORDER_STATUS_VALUES, default: ORDER_STATUS.PENDING },
    statusHistory: { type: [statusEntrySchema], default: [] },
    estimatedReadyAt: Date,
    rejectionReason: { type: String, maxlength: 300 },
    cancellationReason: { type: String, maxlength: 300 },
    cancelledBy: { type: String, enum: ['customer', 'admin'] },
    paymentMethod: { type: String, enum: PAYMENT_METHOD_VALUES, required: true },
    // Denormalized copy of payments.status, written only by payment.service.
    paymentStatus: { type: String, enum: PAYMENT_STATUS_VALUES, default: PAYMENT_STATUS.PENDING },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    rating: { type: Number, min: 1, max: 5 },
    completedAt: Date,
  },
  { timestamps: true },
);

orderSchema.index({ orderNumber: 1 }, { unique: true });
orderSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ restaurant: 1, status: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, customer: 1 });

orderSchema.pre('validate', function checkTotals(next) {
  if (this.fulfillmentType === FULFILLMENT_TYPES.DELIVERY && !this.deliveryAddress?.district) {
    this.invalidate('deliveryAddress', 'Delivery address is required for delivery');
  }
  if (this.fulfillmentType === FULFILLMENT_TYPES.PICKUP) this.deliveryAddress = undefined;
  if (this.totalCents !== this.subtotalCents + (this.deliveryFeeCents || 0)) {
    this.invalidate('totalCents', 'Total must equal subtotal plus delivery fee');
  }
  next();
});

orderSchema.plugin(toJSON);

module.exports = mongoose.model('Order', orderSchema);
