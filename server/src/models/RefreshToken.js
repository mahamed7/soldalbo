const mongoose = require('mongoose');
const toJSON = require('./plugins/toJSON');

const refreshTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
    // 'password': ended by a password change. Such a token is refused, but presenting it later is
    // not treated as theft (the other device simply had not heard yet).
    revokedReason: String,
    replacedByHash: String,
    userAgent: { type: String, maxlength: 200 },
  },
  { timestamps: true },
);

refreshTokenSchema.index({ tokenHash: 1 }, { unique: true });
refreshTokenSchema.index({ user: 1 });
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

refreshTokenSchema.plugin(toJSON);

module.exports = mongoose.model('RefreshToken', refreshTokenSchema);
