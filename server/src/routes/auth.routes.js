const express = require('express');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const { authLimiter, forgotPasswordLimiter } = require('../middleware/rateLimits');
const schemas = require('../validators/auth.schemas');
const c = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', authLimiter, validate({ body: schemas.register }), c.register);
router.post('/login', authLimiter, validate({ body: schemas.login }), c.login);
router.post('/admin/login', authLimiter, validate({ body: schemas.login }), c.adminLogin);
router.post('/refresh', authLimiter, validate({ body: schemas.refresh }), c.refresh);
router.post('/logout', authenticate, validate({ body: schemas.logout }), c.logout);
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate({ body: schemas.forgotPassword }),
  c.forgotPassword,
);
router.post(
  '/reset-password',
  authLimiter,
  validate({ body: schemas.resetPassword }),
  c.resetPassword,
);
router.get('/me', authenticate, c.me);

module.exports = router;
