// Every model: _id → id (string), drop __v and secret fields, nested _id → id too.
const SECRET_FIELDS = ['passwordHash', 'tokenHash', 'codeHash', 'replacedByHash'];

function renameIds(value) {
  if (Array.isArray(value)) return value.map(renameIds);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    if (value._bsontype === 'ObjectId' || value._bsontype === 'ObjectID') return value.toString();
    const out = {};
    for (const [key, v] of Object.entries(value)) {
      if (key === '__v' || SECRET_FIELDS.includes(key)) continue;
      if (key === '_id') out.id = v ? v.toString() : v;
      else out[key] = renameIds(v);
    }
    return out;
  }
  return value;
}

module.exports = function toJSONPlugin(schema) {
  const transform = (_doc, ret) => renameIds(ret);
  schema.set('toJSON', { virtuals: false, versionKey: false, transform });
  schema.set('toObject', { virtuals: false, versionKey: false });
};

module.exports.renameIds = renameIds;
