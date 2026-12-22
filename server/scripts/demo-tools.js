/**
 * Shared by start-demo.js and check-demo.js: which database the tests may use, and hiding secrets
 * in everything that is printed or logged.
 */
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const ENV_FILE = path.join(__dirname, '..', '.env');

/** The values in server/.env. They stay in memory: never print them. */
function readEnv() {
  return fs.existsSync(ENV_FILE) ? dotenv.parse(fs.readFileSync(ENV_FILE)) : {};
}

const databaseName = (uri) => (/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri) || [])[1] || '';

/**
 * The test database: TEST_MONGODB_URI from .env, or a database of its own next to the real one,
 * with "_test" after its name. Anything that could be the real database is refused.
 */
function testDatabaseUri(values) {
  const real = values.MONGODB_URI || '';
  const realName = databaseName(real);
  if (!realName)
    throw new Error('MONGODB_URI in server/.env must end with a database name, such as /sodalbo');
  const uri =
    values.TEST_MONGODB_URI ||
    real.replace(/^(mongodb(?:\+srv)?:\/\/[^/]+\/)[^?]*/, `$1${realName}_test`);
  const name = databaseName(uri);
  if (!name.endsWith('_test') || name === realName) {
    throw new Error('The test database name must end with _test and differ from the real one');
  }
  return { uri, name };
}

const SECRET = /SECRET|PASSWORD|KEY|TOKEN|USER|URI/;

/** Returns a function that hides every secret value of .env, and any database login, in a text. */
function hideSecrets(values) {
  const secrets = Object.entries(values)
    .filter(([name, value]) => SECRET.test(name) && String(value).length >= 4)
    .flatMap(([, value]) => {
      const login = /:\/\/([^:/@]+):([^@]+)@/.exec(value);
      return login ? [value, login[2], decodeURIComponent(login[2]), login[1]] : [value];
    })
    .sort((a, b) => b.length - a.length);
  return (text) =>
    secrets
      .reduce((out, secret) => out.split(secret).join('[hidden]'), String(text))
      .replace(/(mongodb(?:\+srv)?:\/\/)[^\s@/]+@/g, '$1[hidden]@');
}

module.exports = { readEnv, databaseName, testDatabaseUri, hideSecrets };
