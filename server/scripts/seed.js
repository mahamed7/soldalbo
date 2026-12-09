/* eslint-disable no-console */
/**
 * Seeds a DEVELOPMENT database with fictional demo data:
 * 6 restaurants, menus, 8 customers, 6 admins, ~60 orders over the last 14 days.
 *
 *   npm run seed                 (local MongoDB only)
 *   npm run seed -- --allow-remote
 *
 * Every seeded account's password is SEED_ADMIN_PASSWORD from .env. The seed refuses to run
 * when that is empty or when NODE_ENV=production. It REPLACES all data in the target database.
 */
const mongoose = require('mongoose');
const env = require('../src/config/env');
const { connectDb, disconnectDb } = require('../src/config/db');
const models = require('../src/models');
const { password: passwordSchema } = require('../src/validators/common');
const { hashPassword } = require('../src/services/auth.service');
const { orderDateKey, zonedParts } = require('../src/utils/time');
const slugify = require('../src/utils/slug');
const C = require('../src/constants');
const data = require('./seed-data');

const { User, Restaurant, MenuItem, Order, Payment, Counter, RefreshToken, PasswordReset } = models;
const S = C.ORDER_STATUS;
const P = C.PAYMENT_STATUS;

// Small deterministic random generator, so every seed gives the same data.
let state = 42;
const rand = () => {
  state = (state * 1664525 + 1013904223) % 4294967296;
  return state / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (min, max) => min + Math.floor(rand() * (max - min + 1));

function guard() {
  if (env.isProd) throw new Error('Refusing to seed: NODE_ENV=production');
  if (!env.SEED_ADMIN_PASSWORD) {
    throw new Error(
      'Set SEED_ADMIN_PASSWORD in server/.env first (8+ chars, a letter and a digit)',
    );
  }
  const check = passwordSchema.safeParse(env.SEED_ADMIN_PASSWORD);
  if (!check.success) throw new Error(`SEED_ADMIN_PASSWORD: ${check.error.issues[0].message}`);
  const local = /^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(env.MONGODB_URI);
  if (!local && !process.argv.includes('--allow-remote')) {
    throw new Error('MONGODB_URI is not local. Re-run with --allow-remote if you mean it.');
  }
}

async function seedRestaurants() {
  const out = [];
  for (const r of data.restaurants) {
    const categories = Object.keys(r.menu).map((name, i) => ({
      _id: new mongoose.Types.ObjectId(),
      name,
      sortOrder: i,
    }));
    const restaurant = await Restaurant.create({
      name: r.name,
      slug: slugify(r.name),
      description: r.description,
      cuisines: r.cuisines,
      phone: r.phone,
      email: `hello@${r.key}.example.test`,
      address: { city: 'Borama', ...r.address },
      openingHours: r.openingHours,
      isFeatured: r.isFeatured,
      fulfillment: r.fulfillment,
      paymentMethods: r.paymentMethods,
      menuCategories: categories,
      rating: { average: 0, count: 0 },
    });

    const items = [];
    categories.forEach((cat) => {
      r.menu[cat.name].forEach(([name, description, priceCents, compareAtPriceCents], i) => {
        items.push({
          restaurant: restaurant._id,
          categoryId: cat._id,
          name,
          description,
          priceCents,
          compareAtPriceCents,
          sortOrder: i,
        });
      });
    });
    const menuItems = await MenuItem.insertMany(items);
    out.push({ seed: r, restaurant, menuItems });
  }
  return out;
}

async function seedUsers(restaurants, passwordHash) {
  const customers = await User.insertMany(
    data.customers.map((c) => ({
      name: c.name,
      phone: c.phone,
      email: c.email,
      passwordHash,
      role: C.ROLES.CUSTOMER,
      addresses: [{ city: 'Borama', ...c.address, isDefault: true }],
    })),
  );
  const admins = await User.insertMany(
    restaurants.map(({ seed, restaurant }, i) => ({
      name: `${seed.name.split(' ')[0]} Admin`,
      phone: `+25263700000${i + 1}`,
      email: `admin.${seed.key}@sodalbo.test`,
      passwordHash,
      role: C.ROLES.ADMIN,
      restaurant: restaurant._id,
    })),
  );
  return { customers, admins };
}

// Path of statuses an order went through to reach `final`.
function statusPath(final, fulfillmentType) {
  const ready = fulfillmentType === 'pickup' ? S.READY_FOR_PICKUP : S.OUT_FOR_DELIVERY;
  switch (final) {
    case S.PENDING:
      return [S.PENDING];
    case S.ACCEPTED:
      return [S.PENDING, S.ACCEPTED];
    case S.PREPARING:
      return [S.PENDING, S.ACCEPTED, S.PREPARING];
    case S.READY_FOR_PICKUP:
    case S.OUT_FOR_DELIVERY:
      return [S.PENDING, S.ACCEPTED, S.PREPARING, ready];
    case S.COMPLETED:
      return [S.PENDING, S.ACCEPTED, S.PREPARING, ready, S.COMPLETED];
    case S.REJECTED:
      return [S.PENDING, S.REJECTED];
    case S.CANCELLED:
      return rand() < 0.5 ? [S.PENDING, S.CANCELLED] : [S.PENDING, S.ACCEPTED, S.CANCELLED];
    default:
      throw new Error(final);
  }
}

function buildOrder({ customer, admin, entry, createdAt, final, counters, forced }) {
  const { restaurant, menuItems, seed } = entry;
  const f = seed.fulfillment;
  let fulfillmentType = forced?.fulfillmentType;
  if (!fulfillmentType) {
    fulfillmentType =
      f.deliveryEnabled && (!f.pickupEnabled || rand() < 0.65) ? 'delivery' : 'pickup';
  }
  if (final === S.READY_FOR_PICKUP || final === S.OUT_FOR_DELIVERY) {
    fulfillmentType = final === S.READY_FOR_PICKUP ? 'pickup' : 'delivery';
    if (fulfillmentType === 'delivery' && !f.deliveryEnabled) fulfillmentType = 'pickup';
    if (fulfillmentType === 'pickup' && !f.pickupEnabled) fulfillmentType = 'delivery';
  }
  const enabledMethods = ['zaad', 'edahab', 'cash'].filter((m) => seed.paymentMethods[m].enabled);
  const paymentMethod = forced?.paymentMethod || pick(enabledMethods);

  let lines = forced?.lines;
  if (!lines) {
    const count = between(1, 3);
    const chosen = new Set();
    while (chosen.size < count) chosen.add(pick(menuItems));
    lines = [...chosen].map((item) => ({ item, quantity: between(1, 3) }));
  }
  const items = lines.map(({ item, quantity }) => ({
    menuItem: item._id,
    name: item.name,
    imageUrl: item.imageUrl,
    unitPriceCents: item.priceCents,
    quantity,
    specialInstructions: '',
    lineTotalCents: item.priceCents * quantity,
  }));
  let subtotalCents = items.reduce((a, l) => a + l.lineTotalCents, 0);
  if (subtotalCents < f.minOrderCents) {
    items[0].quantity += Math.ceil((f.minOrderCents - subtotalCents) / items[0].unitPriceCents);
    items[0].lineTotalCents = items[0].unitPriceCents * items[0].quantity;
    subtotalCents = items.reduce((a, l) => a + l.lineTotalCents, 0);
  }
  const deliveryFeeCents = fulfillmentType === 'delivery' ? f.deliveryFeeCents : 0;

  const path = statusPath(final, fulfillmentType);
  const statusHistory = path.map((status, i) => ({
    status,
    at: new Date(createdAt.getTime() + i * between(4, 12) * 60 * 1000),
    by: i === 0 || (status === S.CANCELLED && path[i - 1] === S.PENDING) ? customer._id : admin._id,
    byRole: i === 0 || (status === S.CANCELLED && path[i - 1] === S.PENDING) ? 'customer' : 'admin',
    note: status === S.REJECTED ? 'Item finished for today' : undefined,
  }));
  const last = statusHistory[statusHistory.length - 1];

  const key = orderDateKey(createdAt);
  counters[key] = (counters[key] || 0) + 1;
  const orderNumber = `SD-${key}-${String(counters[key]).padStart(4, '0')}`;

  // Payment state that matches the order state.
  let paymentStatus = P.PENDING;
  let transactionRef;
  if (final === S.COMPLETED) paymentStatus = P.CONFIRMED;
  else if (
    paymentMethod !== 'cash' &&
    [S.ACCEPTED, S.PREPARING, S.READY_FOR_PICKUP, S.OUT_FOR_DELIVERY].includes(final)
  ) {
    paymentStatus = rand() < 0.5 ? P.CONFIRMED : P.SUBMITTED;
  } else if (paymentMethod !== 'cash' && final === S.PENDING && rand() < 0.4) {
    paymentStatus = P.SUBMITTED;
  }
  if (forced?.paymentStatus) paymentStatus = forced.paymentStatus;
  if (paymentMethod !== 'cash' && paymentStatus !== P.PENDING) {
    transactionRef = `${paymentMethod === 'zaad' ? 'ZD' : 'ED'}${orderNumber.replace(/\D/g, '')}`;
  }

  const orderId = new mongoose.Types.ObjectId();
  const paymentId = new mongoose.Types.ObjectId();
  const contact = { name: customer.name, phone: customer.phone };
  const address = customer.addresses[0];

  const order = {
    _id: orderId,
    orderNumber,
    customer: customer._id,
    restaurant: restaurant._id,
    idempotencyKey: `seed-${orderNumber}`,
    items,
    subtotalCents,
    deliveryFeeCents,
    totalCents: subtotalCents + deliveryFeeCents,
    fulfillmentType,
    deliveryAddress:
      fulfillmentType === 'delivery'
        ? {
            label: address.label,
            city: address.city,
            district: address.district,
            landmark: address.landmark,
            notes: address.notes,
          }
        : undefined,
    contact,
    status: final,
    statusHistory,
    estimatedReadyAt: path.includes(S.ACCEPTED)
      ? new Date(statusHistory[1].at.getTime() + seed.fulfillment.avgPrepMinutes * 60 * 1000)
      : undefined,
    rejectionReason: final === S.REJECTED ? 'Item finished for today' : undefined,
    cancellationReason:
      final === S.CANCELLED
        ? last.byRole === 'customer'
          ? 'Changed my mind'
          : 'Ran out of ingredients'
        : undefined,
    cancelledBy: final === S.CANCELLED ? last.byRole : undefined,
    paymentMethod,
    paymentStatus,
    payment: paymentId,
    rating: final === S.COMPLETED && rand() < 0.6 ? between(4, 5) : undefined,
    completedAt: final === S.COMPLETED ? last.at : undefined,
    createdAt,
    updatedAt: last.at,
  };

  const payment = {
    _id: paymentId,
    order: orderId,
    restaurant: restaurant._id,
    customer: customer._id,
    method: paymentMethod,
    amountCents: order.totalCents,
    status: paymentStatus,
    provider: 'manual',
    transactionRef,
    payerPhone: transactionRef ? customer.phone : undefined,
    submittedAt: transactionRef ? new Date(createdAt.getTime() + 3 * 60 * 1000) : undefined,
    reviewedAt: paymentStatus === P.CONFIRMED ? last.at : undefined,
    reviewedBy: paymentStatus === P.CONFIRMED ? admin._id : undefined,
    attempts: transactionRef
      ? [
          {
            transactionRef,
            payerPhone: customer.phone,
            submittedAt: createdAt,
            result: paymentStatus === P.CONFIRMED ? 'confirmed' : 'submitted',
          },
        ]
      : [],
    createdAt,
    updatedAt: last.at,
  };
  return { order, payment };
}

async function seedOrders(restaurants, customers, admins) {
  const now = new Date();
  const { minutes } = zonedParts(now);
  const startOfToday = new Date(now.getTime() - minutes * 60 * 1000 - now.getSeconds() * 1000);
  const counters = {};
  const orders = [];
  const payments = [];
  const adminFor = (entry) => admins[restaurants.indexOf(entry)];

  // Past 13 days: mostly completed, some rejected or cancelled.
  const finals = [
    S.COMPLETED,
    S.COMPLETED,
    S.COMPLETED,
    S.COMPLETED,
    S.COMPLETED,
    S.COMPLETED,
    S.REJECTED,
    S.CANCELLED,
  ];
  for (let day = 13; day >= 1; day -= 1) {
    const perDay = between(3, 5);
    const times = Array.from({ length: perDay }, () => between(8 * 60, 21 * 60)).sort(
      (a, b) => a - b,
    );
    for (const minuteOfDay of times) {
      const entry = pick(restaurants);
      const createdAt = new Date(startOfToday.getTime() - day * 86400000 + minuteOfDay * 60000);
      const built = buildOrder({
        customer: pick(customers),
        admin: adminFor(entry),
        entry,
        createdAt,
        final: pick(finals),
        counters,
      });
      orders.push(built.order);
      payments.push(built.payment);
    }
  }

  // Today: the live queue for the demo.
  const barwaaqo = restaurants.find((r) => r.seed.key === 'barwaaqo');
  const todayFinals = [
    S.COMPLETED,
    S.COMPLETED,
    S.OUT_FOR_DELIVERY,
    S.READY_FOR_PICKUP,
    S.PREPARING,
    S.ACCEPTED,
    S.PENDING,
    S.PENDING,
  ];
  const spanMinutes = Math.max(30, Math.min(minutes - 5, 8 * 60));
  todayFinals.forEach((final, i) => {
    const entry = i < 5 ? barwaaqo : pick(restaurants);
    const createdAt = new Date(
      now.getTime() - (spanMinutes - (i * spanMinutes) / todayFinals.length) * 60000,
    );
    const built = buildOrder({
      customer: pick(customers.slice(1)),
      admin: adminFor(entry),
      entry,
      createdAt,
      final,
      counters,
    });
    orders.push(built.order);
    payments.push(built.payment);
  });

  // The order from the prototypes: Amina, 2x Bariis iskukaris + 1x Fresh mango juice,
  // delivery to Sheikh Osman, ZAAD, $12.50, waiting for the restaurant.
  const bariis = barwaaqo.menuItems.find((m) => m.name.startsWith('Bariis iskukaris'));
  const mango = barwaaqo.menuItems.find((m) => m.name === 'Fresh mango juice');
  const demo = buildOrder({
    customer: customers[0],
    admin: adminFor(barwaaqo),
    entry: barwaaqo,
    createdAt: new Date(now.getTime() - 4 * 60000),
    final: S.PENDING,
    counters,
    forced: {
      fulfillmentType: 'delivery',
      paymentMethod: 'zaad',
      paymentStatus: P.PENDING,
      lines: [
        { item: bariis, quantity: 2 },
        { item: mango, quantity: 1 },
      ],
    },
  });
  demo.order.customerNote = 'Call when outside';
  orders.push(demo.order);
  payments.push(demo.payment);

  await Order.insertMany(orders, { timestamps: false });
  await Payment.insertMany(payments, { timestamps: false });
  await Counter.insertMany(
    Object.entries(counters).map(([key, seq]) => ({ _id: `order-${key}`, seq })),
  );

  // Popular meals and ratings come from completed orders.
  const counts = {};
  const ratings = {};
  for (const o of orders) {
    if (o.status !== S.COMPLETED) continue;
    o.items.forEach((l) => {
      counts[l.menuItem] = (counts[l.menuItem] || 0) + l.quantity;
    });
    if (o.rating) (ratings[o.restaurant] = ratings[o.restaurant] || []).push(o.rating);
  }
  await MenuItem.bulkWrite(
    Object.entries(counts).map(([id, n]) => ({
      updateOne: { filter: { _id: id }, update: { orderCount: n } },
    })),
  );
  for (const { restaurant, seed } of restaurants) {
    const list = ratings[restaurant._id] || [];
    // Seeded base reviews plus the ratings from seeded orders.
    const baseCount = 20;
    const total = seed.rating * baseCount + list.reduce((a, b) => a + b, 0);
    const count = baseCount + list.length;
    await Restaurant.updateOne(
      { _id: restaurant._id },
      { rating: { average: Math.round((total / count) * 10) / 10, count } },
    );
  }
  return { orders, demo: demo.order };
}

async function main() {
  guard();
  await connectDb();
  const dbName = mongoose.connection.name;
  console.log(`Seeding database "${dbName}" (all existing data is replaced)...`);

  for (const model of [
    User,
    Restaurant,
    MenuItem,
    Order,
    Payment,
    Counter,
    RefreshToken,
    PasswordReset,
  ]) {
    await model.deleteMany({});
    await model.syncIndexes();
  }

  const passwordHash = await hashPassword(env.SEED_ADMIN_PASSWORD);
  const restaurants = await seedRestaurants();
  const { customers, admins } = await seedUsers(restaurants, passwordHash);
  const { orders, demo } = await seedOrders(restaurants, customers, admins);

  console.log(
    `\n${restaurants.length} restaurants, ${restaurants.reduce((a, r) => a + r.menuItems.length, 0)} menu items, ${customers.length} customers, ${admins.length} admins, ${orders.length} orders.`,
  );
  console.log(`Demo order: ${demo.orderNumber} (Amina Yusuf, Barwaaqo Kitchen, pending).`);
  console.log('\nLog in with any account below; the password is SEED_ADMIN_PASSWORD from .env.');
  console.log('  Customer  amina@example.test  or  0634000001');
  restaurants.forEach(({ seed }, i) =>
    console.log(`  Admin     admin.${seed.key}@sodalbo.test  (${admins[i].phone})  ${seed.name}`),
  );
}

main()
  .catch((err) => {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => disconnectDb());
