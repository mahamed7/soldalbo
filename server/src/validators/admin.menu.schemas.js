const { z } = require('zod');
const { objectId } = require('./common');

// An empty query value (?categoryId=) means "not given".
const optionalQuery = (schema) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

// Uploaded file (/uploads/...) or a web address. Blocks javascript: and other schemes.
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/uploads/') || /^https?:\/\//i.test(v), {
    message: 'Image must be an uploaded image or a web address',
  });

const priceCents = z
  .number({ invalid_type_error: 'Price must be a number of cents' })
  .int('Price must be whole cents')
  .min(10, 'Price must be at least 10 cents')
  .max(100000, 'Price must be at most 100000 cents');

// null clears the "original price".
const compareAtPriceCents = z
  .number({ invalid_type_error: 'Original price must be a number of cents' })
  .int('Original price must be whole cents')
  .max(1000000)
  .nullable();

const itemName = z.string().trim().min(2, 'Name is too short').max(80, 'Name is too long');
const description = z.string().trim().max(300, 'Description is too long');

function compareAboveprice(v, ctx) {
  if (
    v.compareAtPriceCents !== undefined &&
    v.compareAtPriceCents !== null &&
    v.priceCents !== undefined &&
    v.compareAtPriceCents <= v.priceCents
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['compareAtPriceCents'],
      message: 'Original price must be higher than the price',
    });
  }
}

const listItemsQuery = z.object({
  categoryId: optionalQuery(objectId),
  search: optionalQuery(z.string().trim().max(80)),
  availability: optionalQuery(z.enum(['available', 'unavailable'])),
});

const createItem = z
  .object({
    name: itemName,
    description: description.optional(),
    priceCents,
    compareAtPriceCents: compareAtPriceCents.optional(),
    categoryId: objectId,
    imageUrl: imageUrl.optional(),
    isAvailable: z.boolean().optional(),
  })
  .superRefine(compareAboveprice);

const updateItem = z
  .object({
    name: itemName.optional(),
    description: description.optional(),
    priceCents: priceCents.optional(),
    compareAtPriceCents: compareAtPriceCents.optional(),
    categoryId: objectId.optional(),
    imageUrl: imageUrl.optional(),
    isAvailable: z.boolean().optional(),
  })
  .superRefine(compareAboveprice);

const itemAvailability = z.object({ isAvailable: z.boolean() });

const categoryName = z.string().trim().min(1, 'Name is required').max(40, 'Name is too long');
const sortOrder = z.number().int().min(0).max(1000);

const createCategory = z.object({ name: categoryName, sortOrder: sortOrder.optional() });

const updateCategory = z.object({
  name: categoryName.optional(),
  sortOrder: sortOrder.optional(),
});

module.exports = {
  imageUrl,
  listItemsQuery,
  createItem,
  updateItem,
  itemAvailability,
  createCategory,
  updateCategory,
};
