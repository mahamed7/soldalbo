// Customer profile and saved addresses (API_DOCUMENTATION.md §4).
// Every function takes the authenticated user's id and only ever loads that user (S-5).
const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants');
const { User } = require('../models');

const isObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;

const MAX_ADDRESSES = 10;
const ADDRESS_TEXT_FIELDS = ['label', 'city', 'district', 'street', 'landmark', 'notes'];

async function loadCustomer(userId) {
  const user = await User.findOne({ _id: userId, role: ROLES.CUSTOMER, isActive: true });
  if (!user) throw ApiError.notFound();
  return user;
}

/** body: { name?, phone?, email? } — email null removes it. 409 when phone/email belong to someone else. */
async function updateProfile(userId, body) {
  const user = await loadCustomer(userId);
  const { name, phone, email } = body;

  const or = [];
  if (phone && phone !== user.phone) or.push({ phone });
  if (email && email !== user.email) or.push({ email });
  if (or.length) {
    const taken = await User.find({ _id: { $ne: user._id }, $or: or })
      .select('phone email')
      .lean();
    const details = [];
    if (phone && taken.some((t) => t.phone === phone)) {
      details.push({ path: 'phone', message: 'Phone is already registered' });
    }
    if (email && taken.some((t) => t.email === email)) {
      details.push({ path: 'email', message: 'Email is already registered' });
    }
    if (details.length)
      throw ApiError.conflict('An account with these details already exists', details);
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (email !== undefined) user.email = email === null ? undefined : email;
  await user.save();
  return user;
}

/**
 * Keeps exactly one default when any address exists: `preferred` if given, otherwise the
 * current default, otherwise the first address.
 */
function applyDefault(addresses, preferred) {
  if (!addresses.length) return;
  const target = preferred || addresses.find((a) => a.isDefault) || addresses[0];
  for (const a of addresses) a.isDefault = a._id.equals(target._id);
}

function findAddress(user, addressId) {
  const address = isObjectId(addressId) ? user.addresses.id(addressId) : null;
  if (!address) throw ApiError.notFound('Address not found');
  return address;
}

async function listAddresses(userId) {
  const user = await loadCustomer(userId);
  return user.addresses;
}

async function createAddress(userId, body) {
  const user = await loadCustomer(userId);
  if (user.addresses.length >= MAX_ADDRESSES) {
    const message = `You can save at most ${MAX_ADDRESSES} addresses`;
    throw ApiError.badRequest(message, [{ path: 'addresses', message }]);
  }

  const fields = { isDefault: false };
  for (const key of ADDRESS_TEXT_FIELDS) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  user.addresses.push(fields);
  const added = user.addresses[user.addresses.length - 1];
  applyDefault(user.addresses, body.isDefault === true ? added : null);

  await user.save();
  return added;
}

async function updateAddress(userId, addressId, body) {
  const user = await loadCustomer(userId);
  const address = findAddress(user, addressId);

  for (const key of ADDRESS_TEXT_FIELDS) {
    if (key in body) address[key] = body[key]; // undefined clears street/notes
  }

  let preferred = null;
  if (body.isDefault === true) preferred = address;
  else if (body.isDefault === false && address.isDefault) {
    // Hand the default to another address; the only address stays the default.
    preferred = user.addresses.find((a) => !a._id.equals(address._id)) || address;
  }
  applyDefault(user.addresses, preferred);

  await user.save();
  return address;
}

async function deleteAddress(userId, addressId) {
  const user = await loadCustomer(userId);
  const address = findAddress(user, addressId);
  user.addresses.pull(address._id);
  applyDefault(user.addresses, null);
  await user.save();
}

module.exports = {
  MAX_ADDRESSES,
  updateProfile,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
