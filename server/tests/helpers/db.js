const mongoose = require('mongoose');
const { MongoMemoryServer, MongoMemoryReplSet } = require('mongodb-memory-server');
const { connectDb, disconnectDb } = require('../../src/config/db');

let mongo;

// TEST_REPLSET=1 runs the suites on a one-node replica set, like MongoDB Atlas, so the
// transaction code paths are tested too. The default is a standalone server, like a local install.
async function start() {
  mongo = process.env.TEST_REPLSET
    ? await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })
    : await MongoMemoryServer.create();
  await connectDb(mongo.getUri('sodalbo-test'));
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

async function clear() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function stop() {
  await disconnectDb();
  if (mongo) await mongo.stop();
}

// Call at the top of a test file: useTestDb();
function useTestDb() {
  beforeAll(start);
  afterEach(clear);
  afterAll(stop);
}

module.exports = { start, clear, stop, useTestDb };
