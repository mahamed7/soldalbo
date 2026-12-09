const env = require('../../config/env');
const { assertProvider } = require('./PaymentProvider');

let provider;

/** The active provider, chosen by PAYMENT_PROVIDER (manual by default). */
function getProvider() {
  if (provider) return provider;
  switch (env.PAYMENT_PROVIDER) {
    case 'manual':
      provider = require('./manual.provider');
      break;
    case 'mock':
      provider = require('./mock.provider');
      break;
    default:
      // A real adapter is added by the project owner (PAYMENT_INTEGRATION_GUIDE §6).
      throw new Error(`Payment provider "${env.PAYMENT_PROVIDER}" is not installed`);
  }
  return assertProvider(provider);
}

module.exports = { getProvider };
