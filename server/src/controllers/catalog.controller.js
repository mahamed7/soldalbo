const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/respond');
const { buildMeta } = require('../utils/pagination');
const catalog = require('../services/catalog.service');

exports.cuisines = (_req, res) => {
  ok(res, catalog.cuisines());
};

exports.listRestaurants = asyncHandler(async (req, res) => {
  const { search, cuisine, fulfillment, openNow, sort, page, limit } = req.validQuery;
  const { restaurants, total } = await catalog.listRestaurants({
    search,
    cuisine,
    fulfillment,
    openNow,
    sort,
    page,
    limit,
  });
  ok(res, restaurants, buildMeta({ page, limit }, total));
});

exports.listMenuItems = asyncHandler(async (req, res) => {
  const { cuisine, offersOnly, sort, page, limit } = req.validQuery;
  const { items, total } = await catalog.listMenuItems({
    cuisine,
    offersOnly,
    sort,
    page,
    limit,
  });
  ok(res, items, buildMeta({ page, limit }, total));
});

exports.featuredRestaurants = asyncHandler(async (req, res) => {
  ok(res, await catalog.featuredRestaurants(req.validQuery.limit));
});

exports.getRestaurant = asyncHandler(async (req, res) => {
  ok(res, await catalog.getRestaurant(req.params.id));
});

exports.getMenu = asyncHandler(async (req, res) => {
  ok(res, await catalog.getMenu(req.params.id));
});

exports.popularItems = asyncHandler(async (req, res) => {
  ok(res, await catalog.popularItems(req.validQuery.limit));
});

exports.offerItems = asyncHandler(async (req, res) => {
  ok(res, await catalog.offerItems(req.validQuery.limit));
});

exports.getMenuItem = asyncHandler(async (req, res) => {
  ok(res, await catalog.getMenuItem(req.params.id));
});

exports.search = asyncHandler(async (req, res) => {
  const { q, limit } = req.validQuery;
  ok(res, await catalog.search(q, limit));
});
