// S2-04: menu items and categories of the admin's own restaurant.
// Tenant rule: every query includes { restaurant: restaurantId }; anything else is 404.
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { objectId } = require('../../validators/common');
const { Restaurant, MenuItem } = require('../../models');

const MAX_CATEGORIES = 20;

const isId = (v) => objectId.safeParse(v).success;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sameId = (a, b) => String(a) === String(b);

async function loadRestaurant(restaurantId) {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  return restaurant;
}

function assertCategory(restaurant, categoryId) {
  if (!restaurant.menuCategories.some((c) => sameId(c._id, categoryId))) {
    throw ApiError.badRequest('Choose one of your menu categories', [
      { path: 'categoryId', message: 'Category not found' },
    ]);
  }
}

// ---- Menu items ----

async function listItems(restaurantId, { categoryId, search, availability } = {}) {
  const query = { restaurant: restaurantId, isDeleted: false };
  if (categoryId) query.categoryId = categoryId;
  if (search) query.name = new RegExp(escapeRegex(search), 'i');
  if (availability) query.isAvailable = availability === 'available';
  return MenuItem.find(query).sort({ sortOrder: 1, name: 1 });
}

async function getItem(restaurantId, id) {
  if (!isId(id)) throw ApiError.notFound('Menu item not found');
  const item = await MenuItem.findOne({ _id: id, restaurant: restaurantId, isDeleted: false });
  if (!item) throw ApiError.notFound('Menu item not found');
  return item;
}

async function createItem(restaurantId, data) {
  const restaurant = await loadRestaurant(restaurantId);
  assertCategory(restaurant, data.categoryId);
  const { compareAtPriceCents, ...rest } = data;
  return MenuItem.create({
    ...rest,
    ...(compareAtPriceCents !== null && compareAtPriceCents !== undefined
      ? { compareAtPriceCents }
      : {}),
    restaurant: restaurantId,
  });
}

/**
 * Partial update. compareAtPriceCents: null removes the original price. The model re-checks
 * compareAtPriceCents > priceCents against the merged values.
 * Old uploaded images are kept on purpose: past orders snapshot the item's imageUrl.
 */
async function updateItem(restaurantId, id, data) {
  const item = await getItem(restaurantId, id);
  if (data.categoryId !== undefined && !sameId(data.categoryId, item.categoryId)) {
    assertCategory(await loadRestaurant(restaurantId), data.categoryId);
  }
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    item.set(key, value === null ? undefined : value);
  }
  await item.save();
  return item;
}

async function setItemAvailability(restaurantId, id, isAvailable) {
  const item = await getItem(restaurantId, id);
  item.isAvailable = isAvailable;
  await item.save();
  return item;
}

/** Soft delete: the item disappears from menus and lists; past orders keep their snapshot. */
async function deleteItem(restaurantId, id) {
  if (!isId(id)) throw ApiError.notFound('Menu item not found');
  const res = await MenuItem.updateOne(
    { _id: id, restaurant: restaurantId, isDeleted: false },
    { $set: { isDeleted: true } },
  );
  if (res.matchedCount === 0) throw ApiError.notFound('Menu item not found');
}

// ---- Categories ----

const categoryShape = (c, itemCount = 0) => ({
  id: c._id.toString(),
  name: c.name,
  sortOrder: c.sortOrder,
  itemCount,
});

async function countItems(restaurantId, categoryId) {
  return MenuItem.countDocuments({ restaurant: restaurantId, categoryId, isDeleted: false });
}

function assertUniqueName(restaurant, name, exceptId) {
  const lower = name.toLowerCase();
  const taken = restaurant.menuCategories.some(
    (c) => c.name.toLowerCase() === lower && !(exceptId && sameId(c._id, exceptId)),
  );
  if (taken) {
    throw ApiError.conflict('A category with this name already exists', [
      { path: 'name', message: 'Already in use' },
    ]);
  }
}

function findCategory(restaurant, categoryId) {
  const category = isId(categoryId) ? restaurant.menuCategories.id(categoryId) : null;
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

async function listCategories(restaurantId) {
  const [restaurant, counts] = await Promise.all([
    loadRestaurant(restaurantId),
    MenuItem.aggregate([
      {
        $match: { restaurant: new mongoose.Types.ObjectId(String(restaurantId)), isDeleted: false },
      },
      { $group: { _id: '$categoryId', n: { $sum: 1 } } },
    ]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  return [...restaurant.menuCategories]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => categoryShape(c, byId.get(String(c._id)) || 0));
}

async function createCategory(restaurantId, { name, sortOrder }) {
  const restaurant = await loadRestaurant(restaurantId);
  if (restaurant.menuCategories.length >= MAX_CATEGORIES) {
    throw ApiError.badRequest(`You can have at most ${MAX_CATEGORIES} categories`, [
      { path: 'name', message: `At most ${MAX_CATEGORIES} categories` },
    ]);
  }
  assertUniqueName(restaurant, name);
  restaurant.menuCategories.push({
    name,
    sortOrder: sortOrder ?? restaurant.menuCategories.length,
  });
  await restaurant.save();
  return categoryShape(restaurant.menuCategories[restaurant.menuCategories.length - 1], 0);
}

async function updateCategory(restaurantId, categoryId, { name, sortOrder }) {
  const restaurant = await loadRestaurant(restaurantId);
  const category = findCategory(restaurant, categoryId);
  if (name !== undefined) {
    assertUniqueName(restaurant, name, category._id);
    category.name = name;
  }
  if (sortOrder !== undefined) category.sortOrder = sortOrder;
  await restaurant.save();
  return categoryShape(category, await countItems(restaurantId, category._id));
}

async function deleteCategory(restaurantId, categoryId) {
  const restaurant = await loadRestaurant(restaurantId);
  const category = findCategory(restaurant, categoryId);
  const inUse = await countItems(restaurantId, category._id);
  if (inUse > 0) {
    throw ApiError.conflict('Move or delete the items in this category first', [
      { path: 'categoryId', message: `${inUse} item(s) still use this category` },
    ]);
  }
  category.deleteOne();
  await restaurant.save();
}

module.exports = {
  MAX_CATEGORIES,
  listItems,
  getItem,
  createItem,
  updateItem,
  setItemAvailability,
  deleteItem,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
