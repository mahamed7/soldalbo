const { z } = require('zod');
const mongoose = require('mongoose');
const { normalizePhone } = require('../utils/phone');

const objectId = z
  .string()
  .refine(
    (v) => mongoose.Types.ObjectId.isValid(v) && String(new mongoose.Types.ObjectId(v)) === v,
    {
      message: 'Invalid id',
    },
  );

const phone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const normalized = normalizePhone(v);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a valid Somaliland phone number',
      });
      return z.NEVER;
    }
    return normalized;
  });

const email = z.string().trim().toLowerCase().email('Enter a valid email').max(120);

// Policy: at least 8 characters with a letter and a digit. bcrypt reads 72 bytes at most.
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const name = z.string().trim().min(2, 'Name is too short').max(60, 'Name is too long');

const identifier = z.string().trim().min(3).max(120);

module.exports = { objectId, phone, email, password, name, identifier };
