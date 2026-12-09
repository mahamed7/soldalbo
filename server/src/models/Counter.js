const mongoose = require('mongoose');

// { _id: 'order-261206', seq } — incremented atomically.
const counterSchema = new mongoose.Schema(
  { _id: { type: String, required: true }, seq: { type: Number, default: 0 } },
  { timestamps: true, versionKey: false },
);

counterSchema.statics.next = async function next(key, session) {
  const doc = await this.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, session },
  );
  return doc.seq;
};

module.exports = mongoose.model('Counter', counterSchema);
