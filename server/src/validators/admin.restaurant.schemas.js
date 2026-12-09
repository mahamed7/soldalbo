const { z } = require('zod');
const { CUISINE_KEYS } = require('../constants');
const { HHMM } = require('../utils/time');
const { phone, email } = require('./common');
const { imageUrl } = require('./admin.menu.schemas');

const hhmm = z.string().regex(HHMM, 'Use the 24-hour HH:mm format');

// One day. Times may be left out for a closed day; close < open means "closes after midnight".
const openingHour = z
  .object({
    day: z.number().int().min(0).max(6),
    open: hhmm.optional(),
    close: hhmm.optional(),
    closed: z.boolean().default(false),
  })
  .superRefine((h, ctx) => {
    if (h.closed) return;
    for (const key of ['open', 'close']) {
      if (!h[key]) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: 'Time is required' });
      }
    }
  });

const openingHours = z
  .array(openingHour)
  .length(7, 'Give opening hours for all 7 days')
  .superRefine((list, ctx) => {
    if (new Set(list.map((h) => h.day)).size !== 7) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Give one entry for each day (0–6)' });
    }
  })
  .transform((list) => [...list].sort((a, b) => a.day - b.day));

const text = (max) => z.string().trim().max(max);

const updateRestaurant = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80, 'Name is too long').optional(),
  description: text(500).optional(),
  coverImageUrl: imageUrl.optional(),
  logoUrl: imageUrl.optional(),
  cuisines: z
    .array(z.enum(CUISINE_KEYS))
    .min(1, 'Choose at least one cuisine')
    .max(3, 'Choose at most 3 cuisines')
    .transform((list) => [...new Set(list)])
    .optional(),
  phone: phone.optional(),
  email: z.union([email, z.literal('')]).optional(),
  address: z
    .object({
      city: text(60).min(1).optional(),
      district: text(60).optional(),
      street: text(120).optional(),
      landmark: text(120).optional(),
    })
    .optional(),
  openingHours: openingHours.optional(),
});

const availability = z.object({ isAcceptingOrders: z.boolean() });

const cents = (label, max) =>
  z
    .number({ invalid_type_error: `${label} must be a number of cents` })
    .int(`${label} must be whole cents`)
    .min(0, `${label} cannot be negative`)
    .max(max);

const fulfillment = z.object({
  pickupEnabled: z.boolean().optional(),
  deliveryEnabled: z.boolean().optional(),
  deliveryFeeCents: cents('Delivery fee', 100000).optional(),
  minOrderCents: cents('Minimum order', 1000000).optional(),
  deliveryAreaNote: text(200).optional(),
  avgPrepMinutes: z.number().int().min(5).max(120).optional(),
});

// merchantNumber is the restaurant's PUBLIC number customers pay to; not a credential.
const wallet = z.object({
  enabled: z.boolean(),
  merchantNumber: z.string().trim().max(20, 'Merchant number is too long').optional(),
});

const paymentMethods = z.object({
  zaad: wallet.optional(),
  edahab: wallet.optional(),
  cash: z.object({ enabled: z.boolean() }).optional(),
});

module.exports = { openingHours, updateRestaurant, availability, fulfillment, paymentMethods };
