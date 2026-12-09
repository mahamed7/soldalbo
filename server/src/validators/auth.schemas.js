const { z } = require('zod');
const { phone, email, password, name, identifier } = require('./common');

const register = z.object({
  name,
  phone,
  email: z.union([email, z.literal('').transform(() => undefined)]).optional(),
  password,
});

// Login checks the password only; the policy applies when a password is set.
const login = z.object({ identifier, password: z.string().min(1).max(200) });

const refresh = z.object({ refreshToken: z.string().min(20).max(256) });

const logout = z.object({ refreshToken: z.string().min(20).max(256) });

const forgotPassword = z.object({ identifier });

const resetPassword = z.object({
  identifier,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code'),
  newPassword: password,
});

const changePassword = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: password,
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
};
