const mongoose = require('mongoose');
const { PAYMENT_METHOD_VALUES, PAYMENT_STATUS, PAYMENT_STATUS_VALUES } = require('../constants');
const { E164_SOMALILAND } = require('../utils/phone');
const { centsValidator } = require('../utils/money');
const toJSON = require('./plugins/toJSON');

const REF_ACTIVE_STATUSES = [
  PAYMENT_STATUS.SUBMITTED,
  PAYMENT_STATUS.CONFIRMED,
  PAYMENT_STATUS.REFUNDED,
];

const attemptSchema = new mongoose.Schema(
  {
    transactionRef: String,
    payerPhone: String,
    submittedAt: { type: Date, default: Date.now },
    result: { type: String, enum: ['submitted', 'confirmed', 'rejected'], default: 'submitted' },
    reason: String,
  },
  { _id: false },
);

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    method: { type: String, enum: PAYMENT_METHOD_VALUES, required: true },
    amountCents: { type: Number, required: true, validate: centsValidator },
    currency: { type: String, enum: ['USD'], default: 'USD' },
    status: { type: String, enum: PAYMENT_STATUS_VALUES, default: PAYMENT_STATUS.PENDING },
    provider: { type: String, default: 'manual' },
    transactionRef: { type: String, trim: true, uppercase: true, minlength: 4, maxlength: 40 },
    payerPhone: { type: String, match: E164_SOMALILAND },
    refActive: { type: Boolean, default: false },
    submittedAt: Date,
    reviewedAt: Date,
    refundedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String, maxlength: 300 },
    // Admin's note when confirming or marking refunded (e.g. "Refunded via ZAAD 12 Dec").
    reviewNote: { type: String, maxlength: 300 },
    attempts: { type: [attemptSchema], default: [] },
    // SifaloPay: orderRef, sid, startedAt, nextCheckAt. Never secrets, never sent to the app.
    providerData: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true },
);

paymentSchema.index({ order: 1 }, { unique: true });
paymentSchema.index({ restaurant: 1, status: 1, createdAt: -1 });
// S-12: one transaction reference per method while it is in use.
paymentSchema.index(
  { method: 1, transactionRef: 1 },
  { unique: true, partialFilterExpression: { refActive: true } },
);

paymentSchema.pre('validate', function syncRefActive(next) {
  this.refActive = Boolean(this.transactionRef) && REF_ACTIVE_STATUSES.includes(this.status);
  next();
});

paymentSchema.plugin(toJSON);

module.exports = mongoose.model('Payment', paymentSchema);
module.exports.REF_ACTIVE_STATUSES = REF_ACTIVE_STATUSES;
