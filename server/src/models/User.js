const mongoose = require('mongoose');
const { ROLES, ROLE_VALUES } = require('../constants');
const { E164_SOMALILAND } = require('../utils/phone');
const toJSON = require('./plugins/toJSON');

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 30 },
    city: { type: String, trim: true, default: 'Borama', maxlength: 60 },
    district: { type: String, required: true, trim: true, maxlength: 60 },
    street: { type: String, trim: true, maxlength: 120 },
    landmark: { type: String, required: true, trim: true, maxlength: 120 },
    notes: { type: String, trim: true, maxlength: 200 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    phone: { type: String, required: true, match: E164_SOMALILAND },
    email: { type: String, lowercase: true, trim: true, maxlength: 120 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_VALUES, required: true, default: ROLES.CUSTOMER },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: function requiredForAdmin() {
        return this.role === ROLES.ADMIN;
      },
    },
    addresses: {
      type: [addressSchema],
      validate: { validator: (v) => v.length <= 10, message: 'At most 10 saved addresses' },
    },
    isActive: { type: Boolean, default: true },
    lastLoginAt: Date,
    // Login tokens issued before this moment are refused (password changed or reset).
    passwordChangedAt: Date,
  },
  { timestamps: true },
);

userSchema.index({ phone: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1, restaurant: 1 });

userSchema.pre('validate', function stripCustomerOnlyFields(next) {
  if (this.role === ROLES.CUSTOMER) this.restaurant = undefined;
  if (this.role === ROLES.ADMIN && this.addresses && this.addresses.length) this.addresses = [];
  if (this.email === '') this.email = undefined;
  next();
});

userSchema.plugin(toJSON);

module.exports = mongoose.model('User', userSchema);
module.exports.addressSchema = addressSchema;
