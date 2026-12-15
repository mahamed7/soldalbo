const env = require('../../config/env');

const TEMPLATES = {
  password_reset_code: ({ name, code, minutes }) =>
    `Hi ${name}, your SoDalbo reset code is ${code}. It expires in ${minutes} minutes.`,
};

// Kept in memory so tests can read what was "sent".
const sent = [];
const deliveryMode = env.isProd ? 'unavailable' : env.isTest ? 'test' : 'development-log';

async function send({ to, template, data }) {
  const render = TEMPLATES[template];
  if (!render) throw new Error(`Unknown notification template: ${template}`);
  if (deliveryMode === 'unavailable') {
    // This adapter cannot deliver messages. Do not retain reset codes in production memory.
    console.warn(`[notify] ${template} not delivered: no production notifier configured`);
    return;
  }

  const message = render(data);
  sent.push({ to, template, data, message });
  if (sent.length > 50) sent.shift();

  if (env.isTest) return;
  console.log(`[notify → ${to.phone || to.email}] ${message}`);
}

module.exports = { send, sent, deliveryMode };
