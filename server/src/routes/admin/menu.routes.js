const express = require('express');
const validate = require('../../middleware/validate');
const s = require('../../validators/admin.menu.schemas');
const c = require('../../controllers/admin/menu.controller');

// Owner: backend-admin subagent (S2-04). Admin auth + restaurant scope applied at the mount; use req.restaurantId. Paths: /menu-items*, /menu-categories*
// Mounted by the Main Agent in routes/admin/index.js at /. Add routes here; do not edit the mount file.
// Ids are not validated here: a malformed id is reported as 404 by the service.
const router = express.Router();

router.get('/menu-items', validate({ query: s.listItemsQuery }), c.listItems);
router.post('/menu-items', validate({ body: s.createItem }), c.createItem);
router.get('/menu-items/:id', c.getItem);
router.patch('/menu-items/:id', validate({ body: s.updateItem }), c.updateItem);
router.patch(
  '/menu-items/:id/availability',
  validate({ body: s.itemAvailability }),
  c.setItemAvailability,
);
router.delete('/menu-items/:id', c.deleteItem);

router.get('/menu-categories', c.listCategories);
router.post('/menu-categories', validate({ body: s.createCategory }), c.createCategory);
router.patch(
  '/menu-categories/:categoryId',
  validate({ body: s.updateCategory }),
  c.updateCategory,
);
router.delete('/menu-categories/:categoryId', c.deleteCategory);

module.exports = router;
