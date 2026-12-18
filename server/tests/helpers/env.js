// Loaded by Jest before every test file (jest.config.js setupFiles).
const fs = require('fs');

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-secret-that-is-long-enough-123';
process.env.JWT_ACCESS_TTL = '15m';
process.env.RESTAURANT_TIMEZONE = 'Africa/Mogadishu';
process.env.PAYMENT_PROVIDER = 'mock';
process.env.STORAGE = 'disk';
process.env.UPLOAD_DIR = 'tests/.uploads';

// Use the MongoDB already installed on this PC instead of downloading one, when present.
const windowsMongod = 'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe';
if (!process.env.MONGOMS_SYSTEM_BINARY && fs.existsSync(windowsMongod)) {
  process.env.MONGOMS_SYSTEM_BINARY = windowsMongod;
  process.env.MONGOMS_VERSION = '8.3.2';
}

// Tests never use real payment credentials from .env.
for (const key of [
  'SIFALO_API_USER',
  'SIFALO_API_KEY',
  'SIFALO_WEBHOOK_SECRET',
  'SIFALO_TEST_URL',
]) {
  process.env[key] = '';
}
process.env.SIFALO_MODE = 'staging';
