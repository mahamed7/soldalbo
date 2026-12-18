const mongoose = require('mongoose');
const toJSON = require('./plugins/toJSON');

// One message in someone's notification list. Customers get their own; the admins of a restaurant
// share one list for that restaurant. Removed automatically after 30 days.
const notificationSchema = new mongoose.Schema(
  {
    audience: { type: String, enum: ['customer', 'restaurant'], required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },
    type: { type: String, required: true, maxlength: 40 },
    title: { type: String, required: true, maxlength: 80 },
    body: { type: String, required: true, maxlength: 240 },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    orderNumber: String,
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    readAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ audience: 1, user: 1, createdAt: -1 });
notificationSchema.index({ audience: 1, restaurant: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

notificationSchema.plugin(toJSON);

module.exports = mongoose.model('Notification', notificationSchema);
