require('dotenv').config();
const { z } = require('zod');

const DEFAULT_SECRET = 'change-me-long-random';
// The value shipped in .env.example is public, so it must never sign production tokens.
const EXAMPLE_SECRET = 'replace-with-a-random-secret-at-least-32-characters-long';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default('0.0.0.0'),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/sodalbo'),
  JWT_ACCESS_SECRET: z.string().min(16).default(DEFAULT_SECRET),
  JWT_ACCESS_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  CORS_ORIGINS: z.string().default('*'),
  STORAGE: z.enum(['database', 'disk']).default('database'),
  UPLOAD_DIR: z.string().default('uploads'),
  // How many proxies stand in front of the server, so rate limits see the visitor's own address.
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(1),
  RESTAURANT_TIMEZONE: z.string().default('Africa/Mogadishu'),
  NOTIFIER: z.enum(['console']).default('console'),
  SEED_ADMIN_PASSWORD: z.string().optional().default(''),
  PAYMENT_PROVIDER: z.string().default('manual'),
  // SifaloPay (only used when PAYMENT_PROVIDER=sifalopay). staging moves no real money.
  SIFALO_MODE: z.enum(['staging', 'live']).default('staging'),
  SIFALO_API_USER: z.string().trim().optional().default(''),
  SIFALO_API_KEY: z.string().trim().optional().default(''),
  SIFALO_WEBHOOK_SECRET: z.string().trim().optional().default(''),
  // Development only: a local stand-in for the gateway.
  SIFALO_TEST_URL: z.string().optional().default(''),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const fields = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
  // Only names are printed, never values.
  throw new Error(`Invalid environment variables: ${fields}`);
}

const env = parsed.data;

if (env.NODE_ENV === 'production') {
  if (
    [DEFAULT_SECRET, EXAMPLE_SECRET].includes(env.JWT_ACCESS_SECRET) ||
    env.JWT_ACCESS_SECRET.length < 32
  ) {
    throw new Error('JWT_ACCESS_SECRET must be a long random value in production');
  }
  if (env.PAYMENT_PROVIDER === 'mock') {
    throw new Error('PAYMENT_PROVIDER=mock is for tests only');
  }
}

if (env.PAYMENT_PROVIDER === 'sifalopay' && !(env.SIFALO_API_USER && env.SIFALO_API_KEY)) {
  throw new Error('PAYMENT_PROVIDER=sifalopay needs SIFALO_API_USER and SIFALO_API_KEY');
}
env.sifaloGatewayUrl =
  env.SIFALO_MODE === 'live'
    ? 'https://api.sifalopay.com/gateway'
    : 'https://spay-api.sifalo.net/gateway';
if (env.SIFALO_TEST_URL && env.NODE_ENV !== 'production' && env.SIFALO_MODE !== 'live') {
  env.sifaloGatewayUrl = env.SIFALO_TEST_URL;
}

env.isProd = env.NODE_ENV === 'production';
env.isTest = env.NODE_ENV === 'test';
env.corsOrigins = env.CORS_ORIGINS.split(',')
  .map((s) => s.trim())
  .filter(Boolean);

module.exports = env;
