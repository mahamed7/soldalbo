const mongoose = require('mongoose');
const toJSON = require('./plugins/toJSON');

const passwordResetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0, max: 5 },
    usedAt: Date,
  },
  { timestamps: true },
);

passwordResetSchema.index({ user: 1, createdAt: -1 });
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

passwordResetSchema.plugin(toJSON);

module.exports = mongoose.model('PasswordReset', passwordResetSchema);
