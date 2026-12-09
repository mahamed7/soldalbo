const express = require('express');
const authenticate = require('../../middleware/authenticate');
const requireRole = require('../../middleware/requireRole');
const scopeRestaurant = require('../../middleware/scopeRestaurant');

// Every /admin route: signed-in admin, scoped to their own restaurant (req.restaurantId).
const router = express.Router();
router.use(authenticate, requireRole('admin'), scopeRestaurant);

router.use('/orders', require('./orders.routes')); // Main Agent
router.use('/payments', require('./payments.routes')); // Main Agent
router.use('/dashboard', require('./dashboard.routes')); // backend-admin
router.use('/uploads', require('./upload.routes')); // backend-admin
router.use('/restaurant', require('./restaurant.routes')); // backend-admin
router.use('/customers', require('./customers.routes')); // backend-admin
router.use('/profile', require('./profile.routes')); // backend-admin
router.use('/', require('./menu.routes')); // backend-admin: /menu-items, /menu-categories

module.exports = router;
