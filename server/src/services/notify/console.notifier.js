const env = require('../../config/env');

const TEMPLATES = {
  password_reset_code: ({ name, code, minutes }) =>
    `Hi ${name}, your SoDalbo reset code is ${code}. It expires in ${minutes} minutes.`,
};

// Kept in memory so tests can read what was "sent".
const sent = [];

async function send({ to, template, data }) {
  const render = TEMPLATES[template];
  if (!render) throw new Error(`Unknown notification template: ${template}`);
  const message = render(data);
  sent.push({ to, template, data, message });
  if (sent.length > 50) sent.shift();

  if (env.isTest) return;
  if (env.isProd) {
    // Never print codes into production logs. Configure a real notifier (D-10).
    console.warn(`[notify] ${template} not delivered: no production notifier configured`);
    return;
  }
  console.log(`[notify → ${to.phone || to.email}] ${message}`);
}

module.exports = { send, sent };
