const express = require('express');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getProvider } = require('../services/payment');

const router = express.Router();

// Contract: docs/PAYMENT_INTEGRATION_GUIDE.md §5. Each provider checks its own signature.
router.post(
  '/payments/:provider',
  asyncHandler(async (req, res) => {
    if (req.params.provider !== 'sifalopay') {
      throw new ApiError(501, 'NOT_IMPLEMENTED', 'Payment webhooks are not configured');
    }
    await getProvider('sifalopay').handleWebhook(req);
    res.status(200).json({ success: true });
  }),
);

module.exports = router;
