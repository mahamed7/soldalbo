/* eslint-disable no-console */
/**
 * Prepares and starts a demo. Run it with start.cmd in the project folder.
 *
 * 1. First run only: copies the whole project (without node_modules) to a folder next to it.
 * 2. Checks the marking sheet with a second server on port 4100, on the TEST database only.
 * 3. Starts the normal server on port 4000, exactly like "npm start", and the app in its own window.
 * 4. Says when the app has reached the server.
 *
 * It deletes nothing. What it prints is also saved in demo.log, with every secret hidden.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const { spawn, spawnSync } = require('child_process');
const { readEnv, testDatabaseUri, hideSecrets } = require('./demo-tools');

const SERVER = path.join(__dirname, '..');
const ROOT = path.join(SERVER, '..');
const MOBILE = path.join(ROOT, 'mobile');
const LOG = path.join(ROOT, 'demo.log');
const TEST_PORT = 4100;

const values = readEnv();
const PORT = Number(values.PORT) || 4000;
const hide = hideSecrets(values);

fs.writeFileSync(LOG, '');
function say(text) {
  const safe = hide(text);
  console.log(safe);
  fs.appendFileSync(LOG, `${safe}\n`);
}

/** Runs a script of the server and prints its output line by line, without secrets. */
function run(script, { env = {}, onLine } = {}) {
  const child = spawn(process.execPath, [script], { cwd: SERVER, env: { ...process.env, ...env } });
  for (const input of [child.stdout, child.stderr]) {
    readline.createInterface({ input }).on('line', (line) => {
      say(line);
      onLine?.(line);
    });
  }
  child.ended = new Promise((resolve) => child.on('close', resolve));
  return child;
}

async function health(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/health`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitUntilHealthy(port, child) {
  let ended = false;
  void child.ended.then(() => {
    ended = true;
  });
  for (let i = 0; i < 45 && !ended; i += 1) {
    if (await health(port)) return true;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

/** Copies the project once, before anything else happens. Never overwrites a backup. */
function backUp() {
  const project = fs.realpathSync(ROOT);
  const prefix = `${path.basename(project)}-backup-`;
  const parent = path.dirname(project);
  const done = fs
    .readdirSync(parent)
    .find((name) => name.startsWith(prefix) && !name.endsWith('-unfinished'));
  if (done) return say(`Backup: ${done} (made earlier)`);
  const target = path.join(
    parent,
    prefix + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-'),
  );
  say('Backing up the whole project first (without node_modules)...');
  let files = 0;
  // A half-made copy keeps the name "-unfinished", so it is never taken for a backup.
  fs.cpSync(project, `${target}-unfinished`, {
    recursive: true,
    errorOnExist: true,
    force: false,
    filter: (source) => {
      if (path.basename(source) === 'node_modules') return false;
      if (fs.statSync(source).isFile()) files += 1;
      return true;
    },
  });
  fs.renameSync(`${target}-unfinished`, target);
  return say(
    `Backup: ${files} files copied to ${path.basename(target)}, next to the project folder.`,
  );
}

async function checkOnTestDatabase() {
  const test = testDatabaseUri(values);
  say(`\nChecking the marking sheet on the test database "${test.name}"...`);
  if (await health(TEST_PORT)) throw new Error(`something already runs on port ${TEST_PORT}`);
  const env = {
    MONGODB_URI: test.uri,
    PORT: String(TEST_PORT),
    HOST: '127.0.0.1',
    // Never real money, and never the real admin password.
    PAYMENT_PROVIDER: 'manual',
    SEED_ADMIN_PASSWORD: '',
  };
  const server = run('src/server.js', { env });
  try {
    if (!(await waitUntilHealthy(TEST_PORT, server)))
      throw new Error('the test server did not start');
    await run('scripts/check-demo.js', { env }).ended;
  } finally {
    server.kill();
    await server.ended;
  }
}

async function main() {
  say(`Started ${new Date().toString()} with Node ${process.version}`);
  backUp();
  if (!fs.existsSync(path.join(SERVER, '.env')))
    throw new Error('server/.env is missing. See README.md.');

  try {
    await checkOnTestDatabase();
  } catch (err) {
    say(`FAIL  The checks could not run: ${err.message}`);
  }

  let connected = false;
  const watchForApp = (line) => {
    // The checks use another port, so any request here except the health page comes from the app.
    const request = /(GET|POST|PATCH|DELETE) (\/api\/v1\/(?!health)\S*)/.exec(line);
    if (request && !connected) {
      connected = true;
      say(`PASS  The app reached the server (${request[1]} ${request[2].split('?')[0]}).`);
    }
  };

  let server = null;
  say('\nStarting the server for the app...');
  if (await health(PORT)) {
    say(`A server already runs on port ${PORT}. Using that one.`);
  } else {
    server = run('src/server.js', { onLine: watchForApp });
    if (!(await waitUntilHealthy(PORT, server))) {
      server.kill();
      throw new Error('the server did not start. The reason is above.');
    }
  }
  say(`PASS  The server runs and its database answers (http://localhost:${PORT}/api/v1/health).`);

  const addresses = Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a.family === 'IPv4' && !a.internal)
    .map((a) => a.address);
  say(`Addresses of this PC: ${addresses.join(', ') || 'none, connect to Wi-Fi'}`);

  if (process.platform === 'win32') {
    spawnSync('start "SoDalbo app" cmd /k npx expo start', {
      cwd: MOBILE,
      shell: true,
      stdio: 'ignore',
    });
    say(
      'The app opens in a second window: scan the QR code with Expo Go, or press w. Then log in.',
    );
  }
  if (server) {
    say('Keep this window open. Press Ctrl+C to stop the server.\n');
    await server.ended;
  }
}

main().catch((err) => {
  say(`\nFAIL  ${err.message}`);
  process.exitCode = 1;
});
