// Default provider: the customer pays the restaurant's public merchant number on their own
// phone, submits the transaction reference, and the restaurant admin verifies it by hand.
const ApiError = require('../../utils/ApiError');

module.exports = {
  id: 'manual',

  async initiate({ payment, restaurant }) {
    const merchantNumber =
      payment.method === 'cash'
        ? undefined
        : restaurant.paymentMethods?.[payment.method]?.merchantNumber;
    return {
      instructions: { method: payment.method, amountCents: payment.amountCents, merchantNumber },
    };
  },

  // Never confirms: a submitted reference is only a claim until an admin checks it.
  async submitReference() {
    return { status: 'submitted' };
  },

  async checkStatus({ payment }) {
    return { status: payment.status };
  },

  async handleWebhook() {
    throw new ApiError(501, 'NOT_IMPLEMENTED', 'Payment webhooks are not configured');
  },
};
