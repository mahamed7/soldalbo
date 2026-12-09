const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/respond');
const serialize = require('../../utils/serialize');
const menu = require('../../services/admin/menu.service');

// ---- Menu items ----

exports.listItems = asyncHandler(async (req, res) => {
  const items = await menu.listItems(req.restaurantId, req.validQuery);
  ok(
    res,
    items.map((m) => serialize.menuItem(m)),
  );
});

exports.getItem = asyncHandler(async (req, res) => {
  ok(res, serialize.menuItem(await menu.getItem(req.restaurantId, req.params.id)));
});

exports.createItem = asyncHandler(async (req, res) => {
  created(res, serialize.menuItem(await menu.createItem(req.restaurantId, req.body)));
});

exports.updateItem = asyncHandler(async (req, res) => {
  ok(res, serialize.menuItem(await menu.updateItem(req.restaurantId, req.params.id, req.body)));
});

exports.setItemAvailability = asyncHandler(async (req, res) => {
  const item = await menu.setItemAvailability(
    req.restaurantId,
    req.params.id,
    req.body.isAvailable,
  );
  ok(res, serialize.menuItem(item));
});

exports.deleteItem = asyncHandler(async (req, res) => {
  await menu.deleteItem(req.restaurantId, req.params.id);
  ok(res, {});
});

// ---- Categories ----

exports.listCategories = asyncHandler(async (req, res) => {
  ok(res, await menu.listCategories(req.restaurantId));
});

exports.createCategory = asyncHandler(async (req, res) => {
  created(res, await menu.createCategory(req.restaurantId, req.body));
});

exports.updateCategory = asyncHandler(async (req, res) => {
  ok(res, await menu.updateCategory(req.restaurantId, req.params.categoryId, req.body));
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  await menu.deleteCategory(req.restaurantId, req.params.categoryId);
  ok(res, {});
});
