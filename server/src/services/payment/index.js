const env = require('../../config/env');
const { assertProvider } = require('./PaymentProvider');

const load = {
  manual: () => require('./manual.provider'),
  mock: () => require('./mock.provider'),
  sifalopay: () => require('./sifalopay.provider'),
};

/** New payments use PAYMENT_PROVIDER (manual by default). Pass an id for an existing payment. */
function getProvider(id = env.PAYMENT_PROVIDER) {
  if (!load[id]) throw new Error(`Payment provider "${id}" is not installed`);
  return assertProvider(load[id]());
}

module.exports = { getProvider };
