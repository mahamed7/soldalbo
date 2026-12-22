/* eslint-disable no-console */
/**
 * Checks the API against the Milestone 2 marking sheet (rows 1, 2 and 4) on the TEST database.
 * start-demo.js starts a second server for it, on its own port, that uses only that database.
 *
 * It adds its own restaurant, admin, customer, dish and order, and has no delete command: "delete
 * a dish" goes through the API, which only marks the test dish. It refuses to run on a database
 * whose name does not end with _test.
 */
const crypto = require('crypto');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const { connectDb, disconnectDb } = require('../src/config/db');
const { hashPassword } = require('../src/services/auth.service');
const m = require('../src/models');
const { databaseName } = require('./demo-tools');

const API = `http://127.0.0.1:${env.PORT}/api/v1`;
const run = crypto.randomBytes(4).toString('hex');
const digits = (n) => String(crypto.randomInt(10 ** (n - 1), 10 ** n));
let failed = 0;

function check(label, passed, why = '') {
  if (!passed) failed += 1;
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${label}${passed || !why ? '' : `  (${why})`}`);
  return passed;
}

async function call(method, path, { token, body, headers } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, data: json.data, why: `${res.status} ${json.error?.code || ''}` };
}

/** A restaurant that is always open, with one category and one admin. */
async function addTestRestaurant() {
  const restaurant = await m.Restaurant.create({
    name: `Test Kitchen ${run}`,
    slug: `test-kitchen-${run}`,
    description: 'Made by check-demo.js',
    cuisines: ['somali'],
    phone: `+25263${digits(7)}`,
    address: { city: 'Borama', district: 'Sheikh Osman', landmark: 'Test' },
    openingHours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
      day,
      open: '00:00',
      close: '00:00',
      closed: false,
    })),
    isAcceptingOrders: true,
    fulfillment: {
      pickupEnabled: true,
      deliveryEnabled: false,
      avgPrepMinutes: 20,
      minOrderCents: 0,
    },
    paymentMethods: { cash: { enabled: true } },
    menuCategories: [{ name: 'Test dishes', sortOrder: 0 }],
  });
  const password = `Test${digits(8)}`;
  const email = `admin.${run}@test.example`;
  await m.User.create({
    name: 'Test Admin',
    phone: `+25263${digits(7)}`,
    email,
    passwordHash: await hashPassword(password),
    role: 'admin',
    restaurant: restaurant._id,
  });
  return { id: restaurant.id, email, password };
}

async function loginRow() {
  const phone = `+25263${digits(7)}`;
  const password = `Test${digits(8)}`;
  const reg = await call('POST', '/auth/register', {
    body: { name: 'Test Customer', phone, password },
  });
  if (!check('Row 4: a new customer can register', reg.status === 201, reg.why)) return null;
  const saved = await m.User.findById(reg.data.user.id).select('+passwordHash').lean();
  check(
    'Row 4: the database keeps a bcrypt hash, not the password',
    /^\$2/.test(saved?.passwordHash || '') && !JSON.stringify(saved).includes(password),
  );
  const session = await call('POST', '/auth/login', { body: { identifier: phone, password } });
  const token = session.data?.accessToken;
  check('Row 4: login gives a token', Boolean(token), session.why);
  for (const path of ['/me', '/orders', '/admin/orders']) {
    const res = await call('GET', path);
    check(`Row 4: ${path} refuses a request without a token (401)`, res.status === 401, res.why);
  }
  const notAdmin = await call('GET', '/admin/orders', { token });
  check(
    'Row 4: a customer cannot open the admin orders (403)',
    notAdmin.status === 403,
    notAdmin.why,
  );

  const other = await call('POST', '/auth/login', { body: { identifier: phone, password } });
  const { accessToken, refreshToken } = other.data || {};
  await call('POST', '/auth/logout', { token: accessToken, body: { refreshToken } });
  const after = await call('POST', '/auth/refresh', { body: { refreshToken } });
  check('Row 4: after log out the session cannot be renewed', after.status === 401, after.why);
  return { token, phone };
}

/** Returns the id of a dish that stays on the menu, to order. */
async function dishRows(token) {
  const categories = await call('GET', '/admin/menu-categories', { token });
  const categoryId = categories.data?.[0]?.id;
  if (!check('Row 1: the menu comes from the server', Boolean(categoryId), categories.why))
    return null;
  const add = (name) =>
    call('POST', '/admin/menu-items', { token, body: { name, priceCents: 325, categoryId } });
  const created = await add('Test Dish');
  if (!check('Row 1: a dish can be added', created.status === 201, created.why)) return null;
  const { id } = created.data;
  const inList = async () => {
    const list = await call('GET', '/admin/menu-items', { token });
    return Array.isArray(list.data) && list.data.some((item) => item.id === id);
  };
  check('Row 1: the new dish is in the database', Boolean(await m.MenuItem.exists({ _id: id })));
  check('Row 1: the new dish is in the list', await inList());

  await call('PATCH', `/admin/menu-items/${id}`, { token, body: { priceCents: 410 } });
  let row = await m.MenuItem.findById(id).lean();
  check('Row 2: a changed price is in the database', row?.priceCents === 410);
  await call('DELETE', `/admin/menu-items/${id}`, { token });
  row = await m.MenuItem.findById(id).lean();
  check('Row 2: a deleted dish is marked isDeleted in the database', row?.isDeleted === true);
  check('Row 2: a deleted dish leaves the list', !(await inList()));
  return (await add('Test Dish to order')).data?.id;
}

async function orderCheck(customer, admin, menuItemId) {
  const placed = await call('POST', '/orders', {
    token: customer.token,
    headers: { 'Idempotency-Key': crypto.randomUUID() },
    body: {
      restaurantId: admin.restaurantId,
      items: [{ menuItemId, quantity: 2 }],
      fulfillmentType: 'pickup',
      contact: { name: 'Test Customer', phone: customer.phone },
      paymentMethod: 'cash',
    },
  });
  if (!check('Order: a customer can order with cash', placed.status === 201, placed.why)) return;
  const list = await call('GET', '/admin/orders?status=pending', { token: admin.token });
  check(
    'Order: the admin sees the new order',
    Boolean(list.data?.orders.some((o) => o.id === placed.data.id)),
  );
}

async function main() {
  if (!databaseName(env.MONGODB_URI).endsWith('_test')) {
    throw new Error('this is not a test database. Use start.cmd, which chooses the test database.');
  }
  await connectDb();
  try {
    const name = mongoose.connection.db.databaseName;
    if (!name.endsWith('_test'))
      throw new Error('connected to a database that is not a test database');
    console.log(`Test database: ${name}`);
    const kitchen = await addTestRestaurant();
    const customer = await loginRow();
    const session = await call('POST', '/auth/admin/login', {
      body: { identifier: kitchen.email, password: kitchen.password },
    });
    if (check('A restaurant admin can sign in', session.status === 200, session.why)) {
      const admin = { token: session.data.accessToken, restaurantId: kitchen.id };
      const dish = await dishRows(admin.token);
      if (customer && dish) await orderCheck(customer, admin, dish);
    }
  } finally {
    await disconnectDb();
  }
  console.log(failed ? `${failed} checks FAILED.` : 'All checks passed.');
  process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
  console.error('The check stopped:', err.message);
  process.exitCode = 1;
});
