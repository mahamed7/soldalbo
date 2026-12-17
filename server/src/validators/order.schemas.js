const { z } = require('zod');
const { objectId, phone, name } = require('./common');
const { paginationQuery } = require('../utils/pagination');
const { ORDER_STATUS_VALUES, PAYMENT_METHOD_VALUES } = require('../constants');

const text = (max) => z.string().trim().max(max);

const deliveryAddress = z.object({
  label: text(30).min(1),
  city: text(60).optional().default('Borama'),
  district: text(60).min(1, 'District is required'),
  street: text(120).optional(),
  landmark: text(120).min(1, 'Landmark is required'),
  notes: text(200).optional(),
});

const createOrder = z
  .object({
    restaurantId: objectId,
    items: z
      .array(
        z.object({
          menuItemId: objectId,
          quantity: z.number().int().min(1).max(50),
          specialInstructions: text(200).optional(),
        }),
      )
      .min(1, 'Add at least one item')
      .max(30, 'At most 30 lines per order'),
    fulfillmentType: z.enum(['pickup', 'delivery']),
    deliveryAddress: deliveryAddress.optional(),
    contact: z.object({ name, phone }),
    paymentMethod: z.enum(PAYMENT_METHOD_VALUES),
    customerNote: text(300).optional(),
  })
  .superRefine((body, ctx) => {
    if (body.fulfillmentType === 'delivery' && !body.deliveryAddress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['deliveryAddress'],
        message: 'Delivery address is required for delivery',
      });
    }
  });

const idempotencyKey = z
  .string({ required_error: 'Idempotency-Key header is required' })
  .regex(/^[A-Za-z0-9_-]{8,64}$/, 'Idempotency-Key must be 8–64 letters, digits, - or _');

const customerListQuery = z.object({
  scope: z.enum(['active', 'past']).optional(),
  ...paginationQuery,
});

const cancel = z.object({ reason: text(300).optional() });

const paymentReference = z.object({
  transactionRef: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9-]{4,40}$/,
      'Enter the reference from your payment SMS (4–40 letters or digits)',
    ),
  payerPhone: phone,
});

const pay = z.object({ payerPhone: phone });

const rating = z.object({ rating: z.number().int().min(1).max(5) });

// Admin
const statusList = z
  .string()
  .trim()
  .refine(
    (v) => v === 'active' || v.split(',').every((s) => ORDER_STATUS_VALUES.includes(s.trim())),
    'Unknown status',
  );

const adminListQuery = z.object({
  status: statusList.optional(),
  search: text(40).optional(),
  ...paginationQuery,
});

const accept = z.object({ estimatedReadyMinutes: z.number().int().min(5).max(180).optional() });

const reject = z.object({ reason: text(300).min(3, 'Give the customer a reason') });

const changeStatus = z
  .object({
    status: z.enum(['preparing', 'ready_for_pickup', 'out_for_delivery', 'completed', 'cancelled']),
    note: text(300).optional(),
    reason: text(300).optional(),
    confirmCashReceived: z.boolean().optional(),
  })
  .superRefine((body, ctx) => {
    if (body.status === 'cancelled' && !(body.reason && body.reason.length >= 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'A reason is required',
      });
    }
  });

module.exports = {
  createOrder,
  idempotencyKey,
  customerListQuery,
  cancel,
  paymentReference,
  pay,
  rating,
  adminListQuery,
  accept,
  reject,
  changeStatus,
};
