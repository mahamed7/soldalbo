// Tests and development only. Behaves like the manual provider: it never reports a payment
// as confirmed, so a mock run can never be mistaken for a real successful transaction.
const env = require('../../config/env');
const manual = require('./manual.provider');

if (env.isProd) throw new Error('The mock payment provider cannot be used in production');

module.exports = { ...manual, id: 'mock' };
