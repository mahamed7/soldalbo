const express = require('express');
const validate = require('../middleware/validate');
const schemas = require('../validators/catalog.schemas');
const c = require('../controllers/catalog.controller');

// Owner: backend-catalog subagent (S2-01). Public, no auth. Paths: /meta/cuisines, /restaurants*, /menu-items*, /search
// Mounted by the Main Agent in routes/index.js at /. Add routes here; do not edit the mount file.
const router = express.Router();
const byId = validate({ params: schemas.idParam });

router.get('/meta/cuisines', c.cuisines);

// Fixed paths before /:id.
router.get('/restaurants', validate({ query: schemas.listRestaurants }), c.listRestaurants);
router.get('/restaurants/featured', validate({ query: schemas.featured }), c.featuredRestaurants);
router.get('/restaurants/:id', byId, c.getRestaurant);
router.get('/restaurants/:id/menu', byId, c.getMenu);

router.get('/menu-items', validate({ query: schemas.listMenuItems }), c.listMenuItems);
router.get('/menu-items/popular', validate({ query: schemas.itemList }), c.popularItems);
router.get('/menu-items/offers', validate({ query: schemas.itemList }), c.offerItems);
router.get('/menu-items/:id', byId, c.getMenuItem);

router.get('/search', validate({ query: schemas.search }), c.search);

module.exports = router;
