// Catalog read queries (DATABASE_SCHEMA.md §5). Plain functions, explicit parameters, lean results.
// Visibility rules: restaurants with isActive:false and menu items with isDeleted:true are never returned.
const mongoose = require('mongoose');
const env = require('../config/env');
const { Restaurant, MenuItem } = require('../models');
const { isOpenNow } = require('../utils/time');

const RESTAURANT_SORT = {
  isFeatured: -1,
  'rating.average': -1,
  'rating.count': -1,
  name: 1,
  _id: 1,
};
const RESTAURANT_SORT_MODES = {
  recommended: RESTAURANT_SORT,
  rating: { 'rating.average': -1, 'rating.count': -1, name: 1, _id: 1 },
  fastest: { 'fulfillment.avgPrepMinutes': 1, 'rating.average': -1, name: 1, _id: 1 },
  delivery_fee: { 'fulfillment.deliveryFeeCents': 1, 'rating.average': -1, name: 1, _id: 1 },
};
const ITEM_POPULAR_SORT = { orderCount: -1, name: 1, _id: 1 };
const ITEM_SORT_MODES = {
  popular: ITEM_POPULAR_SORT,
  price_asc: { priceCents: 1, orderCount: -1, name: 1, _id: 1 },
  price_desc: { priceCents: -1, orderCount: -1, name: 1, _id: 1 },
};

const isObjectId = (id) =>
  typeof id === 'string' &&
  mongoose.Types.ObjectId.isValid(id) &&
  String(new mongoose.Types.ObjectId(id)) === id;

/** User text is matched literally: every regex metacharacter is escaped (S-11). */
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function textMatch(search) {
  const re = new RegExp(escapeRegex(search), 'i');
  return { $or: [{ name: re }, { description: re }] };
}

function restaurantFilter({ search, cuisine, fulfillment } = {}) {
  const filter = { isActive: true };
  if (search) Object.assign(filter, textMatch(search));
  if (cuisine) filter.cuisines = cuisine;
  if (fulfillment === 'pickup') filter['fulfillment.pickupEnabled'] = true;
  if (fulfillment === 'delivery') filter['fulfillment.deliveryEnabled'] = true;
  return filter;
}

// Asked on every home screen, and names rarely change: kept for a minute, or until an admin edits one.
const NAMES_TTL_MS = 60_000;
let namesCache;

/** { [restaurantId]: name } for all active restaurants. */
async function activeRestaurantNames() {
  // Tests create restaurants directly in the database, so they always read fresh names.
  if (!env.isTest && namesCache && namesCache.until > Date.now()) return namesCache.names;
  const rows = await Restaurant.find({ isActive: true }).select('name').lean();
  const names = new Map(rows.map((r) => [String(r._id), r.name]));
  namesCache = { names, until: Date.now() + NAMES_TTL_MS };
  return names;
}

function forgetRestaurantNames() {
  namesCache = undefined;
}

const withRestaurantName = (names) => (item) => ({
  ...item,
  restaurantName: names.get(String(item.restaurant)),
});

/**
 * Active restaurants, featured first, then by rating. Returns { restaurants, total }.
 *
 * openNow cannot be a Mongo query: isOpenNow is computed in JS (utils/time.isOpenNow) from the
 * manual toggle plus opening hours in the restaurant timezone, including past-midnight hours.
 * The catalogue is small (tens of restaurants), so with openNow we fetch every matching active
 * restaurant, filter in memory and paginate the result. Revisit if the catalogue grows large.
 */
async function listRestaurants({
  search,
  cuisine,
  fulfillment,
  openNow = false,
  sort = 'recommended',
  page = 1,
  limit = 20,
  now = new Date(),
} = {}) {
  const filter = restaurantFilter({ search, cuisine, fulfillment });
  const order = RESTAURANT_SORT_MODES[sort] || RESTAURANT_SORT;
  const skip = (page - 1) * limit;

  if (openNow) {
    const all = await Restaurant.find(filter).sort(order).lean();
    const open = all.filter((r) => isOpenNow(r, now));
    return { restaurants: open.slice(skip, skip + limit), total: open.length };
  }

  const [restaurants, total] = await Promise.all([
    Restaurant.find(filter).sort(order).skip(skip).limit(limit).lean(),
    Restaurant.countDocuments(filter),
  ]);
  return { restaurants, total };
}

async function featuredRestaurants(limit = 10) {
  return Restaurant.find({ isActive: true, isFeatured: true })
    .sort(RESTAURANT_SORT)
    .limit(limit)
    .lean();
}

/** One active restaurant, or null (also null for a malformed id). */
async function activeRestaurantById(id) {
  if (!isObjectId(String(id))) return null;
  return Restaurant.findOne({ _id: id, isActive: true }).lean();
}

/** Available, not-deleted items from active restaurants, filtered and paginated for Explore. */
async function listMenuItems({ cuisine, offersOnly = false, sort = 'popular', page = 1, limit = 20 } = {}) {
  const names = await activeRestaurantNames();
  let restaurantIds = [...names.keys()];
  if (cuisine) {
    const matching = await Restaurant.find({ isActive: true, cuisines: cuisine }).select('_id').lean();
    restaurantIds = matching.map((r) => String(r._id));
  }
  const filter = {
    restaurant: { $in: restaurantIds },
    isDeleted: false,
    isAvailable: true,
  };
  if (offersOnly) {
    filter.compareAtPriceCents = { $ne: null };
    filter.$expr = { $gt: ['$compareAtPriceCents', '$priceCents'] };
  }
  const order = ITEM_SORT_MODES[sort] || ITEM_POPULAR_SORT;
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    MenuItem.find(filter).sort(order).skip(skip).limit(limit).lean(),
    MenuItem.countDocuments(filter),
  ]);
  return { items: items.map(withRestaurantName(names)), total };
}

/** Available, not-deleted items from active restaurants by orderCount desc, with restaurantName. */
async function popularItems(limit = 10) {
  const names = await activeRestaurantNames();
  const items = await MenuItem.find({
    restaurant: { $in: [...names.keys()] },
    isDeleted: false,
    isAvailable: true,
  })
    .sort(ITEM_POPULAR_SORT)
    .limit(limit)
    .lean();
  return items.map(withRestaurantName(names));
}

/** Available, not-deleted items from active restaurants with compareAtPriceCents > priceCents. */
async function offerItems(limit = 10) {
  const names = await activeRestaurantNames();
  const items = await MenuItem.find({
    restaurant: { $in: [...names.keys()] },
    isDeleted: false,
    isAvailable: true,
    compareAtPriceCents: { $ne: null },
    $expr: { $gt: ['$compareAtPriceCents', '$priceCents'] },
  })
    .sort(ITEM_POPULAR_SORT)
    .limit(limit)
    .lean();
  return items.map(withRestaurantName(names));
}

/**
 * A not-deleted item whose restaurant is active: { item, restaurant } or null.
 * Unavailable items are returned (the client shows them as unavailable).
 */
async function visibleMenuItemById(id) {
  if (!isObjectId(String(id))) return null;
  const item = await MenuItem.findOne({ _id: id, isDeleted: false }).lean();
  if (!item) return null;
  const restaurant = await activeRestaurantById(String(item.restaurant));
  if (!restaurant) return null;
  return { item, restaurant };
}

/**
 * Restaurants and items whose name or description contains q (case-insensitive, literal match).
 * Items: not deleted, from active restaurants, with restaurantName; unavailable ones included.
 */
async function searchAll(q, limit = 10) {
  const match = textMatch(q);
  const names = await activeRestaurantNames();
  const [restaurants, items] = await Promise.all([
    Restaurant.find({ isActive: true, ...match })
      .sort(RESTAURANT_SORT)
      .limit(limit)
      .lean(),
    MenuItem.find({ restaurant: { $in: [...names.keys()] }, isDeleted: false, ...match })
      .sort(ITEM_POPULAR_SORT)
      .limit(limit)
      .lean(),
  ]);
  return { restaurants, items: items.map(withRestaurantName(names)) };
}

/**
 * Menu of an active restaurant: { restaurant, categories: [{ _id, name, sortOrder, items }] }
 * sorted by category sortOrder then item sortOrder (name breaks ties). Deleted items are
 * excluded; unavailable ones are kept. Items whose categoryId is not one of the restaurant's
 * categories are left out. Returns null when the restaurant is missing or inactive.
 */
async function restaurantMenu(restaurantId) {
  const restaurant = await activeRestaurantById(String(restaurantId));
  if (!restaurant) return null;

  const items = await MenuItem.find({ restaurant: restaurant._id, isDeleted: false })
    .sort({ sortOrder: 1, name: 1, _id: 1 })
    .lean();

  const byCategory = new Map();
  for (const item of items) {
    const key = String(item.categoryId);
    if (!byCategory.has(key)) byCategory.set(key, []);
    byCategory.get(key).push(item);
  }

  const categories = [...(restaurant.menuCategories || [])]
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    .map((c) => ({
      _id: c._id,
      name: c.name,
      sortOrder: c.sortOrder,
      items: byCategory.get(String(c._id)) || [],
    }));

  return { restaurant, categories };
}

module.exports = {
  forgetRestaurantNames,
  escapeRegex,
  isObjectId,
  listRestaurants,
  listMenuItems,
  featuredRestaurants,
  activeRestaurantById,
  popularItems,
  offerItems,
  visibleMenuItemById,
  searchAll,
  restaurantMenu,
};
