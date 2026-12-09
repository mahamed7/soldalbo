// Admin dashboard, customers and profile.
const { z } = require('zod');
const { paginationQuery } = require('../utils/pagination');
const { name, phone, email } = require('./common');
const { changePassword } = require('./auth.schemas');

const dashboardQuery = z.object({
  days: z.coerce.number().int().min(1).max(30).default(7),
});

const customersQuery = z.object({
  search: z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().max(60).optional()),
  ...paginationQuery,
});

const updateProfile = z.object({
  name: name.optional(),
  email: z.union([email, z.literal('')]).optional(),
  phone: phone.optional(),
});

module.exports = { dashboardQuery, customersQuery, updateProfile, changePassword };
