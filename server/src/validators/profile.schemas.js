const { z } = require('zod');
const { phone, email, name } = require('./common');
const { changePassword } = require('./auth.schemas');

// PATCH /me. email: '' or null removes it.
const updateProfile = z.object({
  name: name.optional(),
  phone: phone.optional(),
  email: z.union([email, z.literal('').transform(() => null), z.null()]).optional(),
});

const text = (max) => z.string().trim().min(1, 'Required').max(max);
// Optional text: '' or null clears the field.
const clearable = (max) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .optional()
    .transform((v) => (v === null || v === '' ? undefined : v));

const addressFields = {
  label: text(30),
  city: text(60),
  district: text(60),
  street: clearable(120),
  landmark: text(120),
  notes: clearable(200),
  isDefault: z.boolean(),
};

const createAddress = z.object({
  ...addressFields,
  city: addressFields.city.optional(),
  isDefault: addressFields.isDefault.optional(),
});

const updateAddress = z.object({
  label: addressFields.label.optional(),
  city: addressFields.city.optional(),
  district: addressFields.district.optional(),
  street: addressFields.street,
  landmark: addressFields.landmark.optional(),
  notes: addressFields.notes,
  isDefault: addressFields.isDefault.optional(),
});

// Ids are checked in the service so a malformed id is a 404, like someone else's address.
const addressParam = z.object({ addressId: z.string().max(64) });

module.exports = { updateProfile, changePassword, createAddress, updateAddress, addressParam };
