const mongoose = require('mongoose');

// A photo uploaded by a restaurant admin (3 MB at most, checked before it gets here).
const imageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

module.exports = mongoose.model('Image', imageSchema);
