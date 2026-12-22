const env = require('./config/env');
const { connectDb, connectionHelp, disconnectDb, canUseTransactions } = require('./config/db');
const { createApp } = require('./app');
const { Restaurant } = require('./models');
const { startSweeper } = require('./services/payment/walletCharge');

async function main() {
  await connectDb();
  console.log(
    `MongoDB connected (${canUseTransactions() ? 'transactions on' : 'standalone: ordered writes'})`,
  );

  if (!(await Restaurant.exists({}))) {
    console.warn('This database has no restaurants, so the app will look empty. See "Add the demo data" in README.md.');
  }

  const app = createApp();
  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(`SoDalbo API listening on ${env.HOST}:${env.PORT}/api/v1 (${env.NODE_ENV})`);
  });

  const stopSweeper = startSweeper();

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    stopSweeper();
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Failed to start:', err.message);
  const help = connectionHelp(err);
  if (help) console.error(help);
  process.exit(1);
});
