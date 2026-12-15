const env = require('./config/env');
const { connectDb, disconnectDb, canUseTransactions } = require('./config/db');
const { createApp } = require('./app');

async function main() {
  await connectDb();
  console.log(
    `MongoDB connected (${canUseTransactions() ? 'transactions on' : 'standalone: ordered writes'})`,
  );

  const app = createApp();
  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(`SoDalbo API listening on ${env.HOST}:${env.PORT}/api/v1 (${env.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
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
  process.exit(1);
});
