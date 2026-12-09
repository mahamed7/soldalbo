const { z } = require('zod');
const { paginationQuery } = require('../utils/pagination');
const { PAYMENT_METHOD_VALUES, PAYMENT_STATUS_VALUES } = require('../constants');

const listQuery = z.object({
  status: z.enum(PAYMENT_STATUS_VALUES).optional(),
  method: z.enum(PAYMENT_METHOD_VALUES).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  ...paginationQuery,
});

const confirm = z.object({ note: z.string().trim().max(300).optional() });

const reject = z.object({
  reason: z.string().trim().min(3, 'Tell the customer why').max(300),
});

const markRefunded = z.object({
  note: z.string().trim().min(3, 'Say how and when you refunded').max(300),
});

module.exports = { listQuery, confirm, reject, markRefunded };
