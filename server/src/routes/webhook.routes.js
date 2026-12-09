const express = require('express');

const router = express.Router();

// Placeholder until the project owner configures a payment provider.
// Contract: docs/PAYMENT_INTEGRATION_GUIDE.md. No credentials live in this code.
router.post('/payments/:provider', (_req, res) => {
  res.status(501).json({
    success: false,
    error: { code: 'NOT_IMPLEMENTED', message: 'Payment webhooks are not configured' },
  });
});

module.exports = router;
