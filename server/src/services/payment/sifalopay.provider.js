// Wallet payments charged through SifaloPay. The flow lives in walletCharge.js.
const ApiError = require('../../utils/ApiError');

module.exports = {
  id: 'sifalopay',

  async initiate({ payment }) {
    return { instructions: { method: payment.method, amountCents: payment.amountCents } };
  },

  async submitReference() {
    throw ApiError.invalidTransition('Pay this order in the app instead of sending a reference');
  },

  async checkStatus({ payment }) {
    return { status: payment.status };
  },

  async handleWebhook(req) {
    return require('./walletCharge').handleWebhook(req);
  },
};
