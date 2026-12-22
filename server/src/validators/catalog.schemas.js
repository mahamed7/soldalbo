const { z } = require('zod');
const { CUISINE_KEYS, FULFILLMENT_TYPE_VALUES } = require('../constants');
const { paginationQuery } = require('../utils/pagination');

// Query strings are text: accept true/false/1/0 (z.coerce.boolean would read "false" as true).
const queryBool = z.enum(['true', 'false', '1', '0']).transform((v) => v === 'true' || v === '1');

// Empty text means "no filter".
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const limit = (max, def) => z.coerce.number().int().min(1).max(max).default(def);

const RESTAURANT_SORTS = ['recommended', 'rating', 'fastest', 'delivery_fee'];
const ITEM_SORTS = ['popular', 'price_asc', 'price_desc'];

const listRestaurants = z.object({
  search: optionalText(100),
  cuisine: z.enum(CUISINE_KEYS).optional(),
  fulfillment: z.enum(FULFILLMENT_TYPE_VALUES).optional(),
  openNow: queryBool.optional(),
  sort: z.enum(RESTAURANT_SORTS).default('recommended'),
  ...paginationQuery,
});

const listMenuItems = z.object({
  cuisine: z.enum(CUISINE_KEYS).optional(),
  offersOnly: queryBool.optional(),
  sort: z.enum(ITEM_SORTS).default('popular'),
  ...paginationQuery,
});

const featured = z.object({ limit: limit(10, 10) });

const itemList = z.object({ limit: limit(50, 10) });

const search = z.object({
  q: z.string().trim().min(2, 'Type at least 2 characters').max(100),
  limit: limit(50, 10),
});

// Ids are checked in the service so a malformed id is a 404, like a missing one.
const idParam = z.object({ id: z.string().max(64) });

module.exports = { listRestaurants, listMenuItems, featured, itemList, search, idParam };
