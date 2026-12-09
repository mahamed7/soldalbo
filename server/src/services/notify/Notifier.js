/**
 * Notifier interface (decision D-10, approved 2026-12-08).
 *
 *   send({ to: { phone?, email? }, template: string, data: object }) => Promise<void>
 *
 * Templates in use: 'password_reset_code' { name, code, minutes }.
 * Development uses the console notifier. The project owner chooses SMS or email for
 * production and adds that adapter here; its credentials come from env, never from code.
 */
const env = require('../../config/env');

let instance;

function getNotifier() {
  if (instance) return instance;
  switch (env.NOTIFIER) {
    case 'console':
    default:
      instance = require('./console.notifier');
  }
  return instance;
}

// Tests may swap the notifier.
function setNotifier(notifier) {
  instance = notifier;
}

module.exports = { getNotifier, setNotifier };
