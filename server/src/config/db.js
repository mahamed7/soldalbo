const mongoose = require('mongoose');
const env = require('./env');

mongoose.set('strictQuery', true);

let supportsTransactions = false;

async function connectDb(uri = env.MONGODB_URI) {
  await mongoose.connect(uri, { autoIndex: true });
  // Transactions need a replica set (Atlas or `mongod --replSet`). A plain local
  // mongod is standalone, so services fall back to ordered writes.
  try {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }
  return mongoose.connection;
}

async function disconnectDb() {
  await mongoose.disconnect();
}

function dbIsUp() {
  return mongoose.connection.readyState === 1;
}

function canUseTransactions() {
  return supportsTransactions;
}

module.exports = { connectDb, disconnectDb, dbIsUp, canUseTransactions };
