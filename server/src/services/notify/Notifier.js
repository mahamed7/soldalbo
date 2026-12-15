/**
 * Notifier interface (decision D-10, approved 2026-12-08).
 *
 *   deliveryMode: 'sent' | 'development-log' | 'test' | 'unavailable'
 *   send({ to: { phone?, email? }, template: string, data: object }) => Promise<void>
 *
 * Templates in use: 'password_reset_code' { name, code, minutes }.
 * Development uses the console notifier. Production SMS/email delivery is not configured;
 * the project owner chooses an adapter and keeps credentials in env, never in code.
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
