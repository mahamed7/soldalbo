const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');

mongoose.set('strictQuery', true);

let supportsTransactions = false;

const PUBLIC_DNS = ['8.8.8.8', '1.1.1.1'];

/** The router could not look up a mongodb+srv:// address (common on home networks with Windows). */
function isDnsFailure(err) {
  return ['querySrv', 'queryTxt'].includes(err?.syscall);
}

/** Plain advice for the terminal. Never prints the address, because it holds the password. */
function connectionHelp(err) {
  const text = `${err?.name} ${err?.message}`;
  if (isDnsFailure(err)) {
    return 'The database address was not found. Check the internet connection and the host name in MONGODB_URI.';
  }
  if (/bad auth|authentication failed/i.test(text)) {
    return 'The database refused the user name or password in MONGODB_URI. Check Atlas > Database Access.';
  }
  if (/ServerSelection|whitelist|ECONNREFUSED|ETIMEDOUT/i.test(text)) {
    return 'The database did not answer. In Atlas, check that the cluster is running and add your IP address under Network Access. For MongoDB on this PC, check that it is started.';
  }
  return '';
}

async function connectDb(uri = env.MONGODB_URI) {
  // Shorter than the app's 15 s timeout, so the app gets a clear answer instead of a timeout.
  const options = { autoIndex: true, serverSelectionTimeoutMS: 8000 };
  try {
    await mongoose.connect(uri, options);
  } catch (err) {
    if (!isDnsFailure(err)) throw err;
    console.warn('The network could not look up the database address. Trying public DNS.');
    dns.setServers(PUBLIC_DNS);
    await mongoose.disconnect();
    await mongoose.connect(uri, options);
  }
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

module.exports = { connectionHelp, connectDb, disconnectDb, dbIsUp, canUseTransactions };
