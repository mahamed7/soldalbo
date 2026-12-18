// S2-09: the signed-in admin's own profile.
const ApiError = require('../../utils/ApiError');
const { Restaurant, User } = require('../../models');
const auth = require('../auth.service');

async function getProfile(user) {
  const restaurant = await Restaurant.findById(user.restaurant);
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  return { user, restaurant };
}

/** user is the loaded mongoose document (req.user). Duplicate phone or email → 409. */
async function updateProfile(user, { name, email, phone }) {
  const or = [];
  if (phone !== undefined && phone !== user.phone) or.push({ phone });
  if (email && email !== user.email) or.push({ email });
  if (or.length) {
    const taken = await User.findOne({ _id: { $ne: user._id }, $or: or }).lean();
    if (taken) {
      const details = [];
      if (phone && taken.phone === phone)
        details.push({ path: 'phone', message: 'Already in use' });
      if (email && taken.email === email)
        details.push({ path: 'email', message: 'Already in use' });
      throw ApiError.conflict('An account with these details already exists', details);
    }
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (email !== undefined) user.email = email === '' ? undefined : email;
  await user.save();
  return user;
}

async function changePassword(user, body, userAgent) {
  return auth.changePassword(user._id, body, userAgent);
}

module.exports = { getProfile, updateProfile, changePassword };
