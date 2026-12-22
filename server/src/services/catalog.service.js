// Public catalog (API_DOCUMENTATION.md §3). Reads come from queries/catalog.queries.js and are
// shaped with utils/serialize.js. Inactive restaurants, deleted items and malformed ids are 404.
const ApiError = require('../utils/ApiError');
const serialize = require('../utils/serialize');
const { CUISINES } = require('../constants');
const catalog = require('../queries/catalog.queries');

function cuisines() {
  return CUISINES.map(({ key, label }) => ({ key, label }));
}

async function listRestaurants(filters) {
  const now = new Date();
  const { restaurants, total } = await catalog.listRestaurants({ ...filters, now });
  return { restaurants: restaurants.map((r) => serialize.restaurantSummary(r, now)), total };
}

async function listMenuItems(filters) {
  const { items, total } = await catalog.listMenuItems(filters);
  return { items: items.map(withName), total };
}

async function featuredRestaurants(limit) {
  const now = new Date();
  const rows = await catalog.featuredRestaurants(limit);
  return rows.map((r) => serialize.restaurantSummary(r, now));
}

async function getRestaurant(id) {
  const restaurant = await catalog.activeRestaurantById(id);
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  return serialize.restaurant(restaurant);
}

async function getMenu(restaurantId) {
  const menu = await catalog.restaurantMenu(restaurantId);
  if (!menu) throw ApiError.notFound('Restaurant not found');
  return {
    categories: menu.categories.map((c) => ({
      id: serialize.str(c._id),
      name: c.name,
      items: c.items.map((item) => serialize.menuItem(item)),
    })),
  };
}

const withName = (item) => serialize.menuItem(item, { restaurantName: item.restaurantName });

async function popularItems(limit) {
  return (await catalog.popularItems(limit)).map(withName);
}

async function offerItems(limit) {
  return (await catalog.offerItems(limit)).map(withName);
}

async function getMenuItem(id) {
  const found = await catalog.visibleMenuItemById(id);
  if (!found) throw ApiError.notFound('Menu item not found');
  return {
    ...serialize.menuItem(found.item),
    restaurant: serialize.restaurantSummary(found.restaurant),
  };
}

async function search(q, limit) {
  const now = new Date();
  const { restaurants, items } = await catalog.searchAll(q, limit);
  return {
    restaurants: restaurants.map((r) => serialize.restaurantSummary(r, now)),
    items: items.map(withName),
  };
}

module.exports = {
  cuisines,
  listRestaurants,
  listMenuItems,
  featuredRestaurants,
  getRestaurant,
  getMenu,
  popularItems,
  offerItems,
  getMenuItem,
  search,
};
