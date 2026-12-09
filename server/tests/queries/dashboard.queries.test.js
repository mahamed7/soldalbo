const mongoose = require('mongoose');
const { useTestDb } = require('../helpers/db');
const { createRestaurant, createCustomer } = require('../helpers/factories');
const { Order, Payment } = require('../../src/models');
const {
  todayStats,
  salesByDay,
  recentOrders,
  shiftDate,
} = require('../../src/queries/dashboard.queries');

useTestDb();

const TZ = 'Africa/Mogadishu'; // UTC+3, no DST
let seq = 0;

// Local helper: an order (+ payment) at a fixed time.
async function createOrder(restaurant, customer, opts = {}) {
  const {
    status = 'pending',
    paymentStatus = 'pending',
    totalCents = 1000,
    createdAt,
    method = 'cash',
  } = opts;
  seq += 1;
  const order = await Order.create({
    orderNumber: `SD-TEST-${String(seq).padStart(4, '0')}`,
    customer: customer._id,
    restaurant: restaurant._id,
    idempotencyKey: `dash-key-${seq}`,
    items: [
      {
        menuItem: new mongoose.Types.ObjectId(),
        name: 'Test meal',
        unitPriceCents: totalCents,
        quantity: 1,
        lineTotalCents: totalCents,
      },
    ],
    subtotalCents: totalCents,
    totalCents,
    fulfillmentType: 'pickup',
    contact: { name: customer.name, phone: customer.phone },
    status,
    paymentMethod: method,
    paymentStatus,
  });
  const payment = await Payment.create({
    order: order._id,
    restaurant: restaurant._id,
    customer: customer._id,
    method,
    amountCents: totalCents,
    status: paymentStatus,
  });
  const set = { payment: payment._id };
  if (createdAt) set.createdAt = createdAt;
  await Order.collection.updateOne({ _id: order._id }, { $set: set });
  return order;
}

// 12:00 local on 8 Dec 2026.
const NOW = new Date('2026-12-08T09:00:00Z');

describe('shiftDate', () => {
  it('moves across month and year ends', () => {
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDate('2027-01-01', -1)).toBe('2026-12-31');
    expect(shiftDate('2026-12-08', 0)).toBe('2026-12-08');
  });
});

describe('todayStats', () => {
  it('counts the local day only (00:30 local is today, 23:30 local yesterday is not)', async () => {
    const r = await createRestaurant();
    const c = await createCustomer();
    // 00:30 local 8 Dec = 21:30 UTC 7 Dec.
    await createOrder(r, c, { createdAt: new Date('2026-12-07T21:30:00Z') });
    // 23:30 local 7 Dec = 20:30 UTC 7 Dec.
    await createOrder(r, c, { createdAt: new Date('2026-12-07T20:30:00Z') });
    // 23:30 local 8 Dec is still today.
    await createOrder(r, c, { createdAt: new Date('2026-12-08T20:30:00Z') });

    const stats = await todayStats(r._id, TZ, NOW);
    expect(stats.totalOrders).toBe(2);
    expect(stats.pending).toBe(2);
  });

  it('counts statuses and revenue = completed orders with a confirmed payment', async () => {
    const r = await createRestaurant();
    const c = await createCustomer();
    const at = new Date('2026-12-08T06:00:00Z');
    await createOrder(r, c, {
      createdAt: at,
      status: 'completed',
      paymentStatus: 'confirmed',
      totalCents: 1200,
    });
    await createOrder(r, c, {
      createdAt: at,
      status: 'completed',
      paymentStatus: 'confirmed',
      totalCents: 800,
    });
    // Completed but payment not confirmed: no revenue.
    await createOrder(r, c, {
      createdAt: at,
      status: 'completed',
      paymentStatus: 'pending',
      totalCents: 5000,
    });
    // Confirmed but not completed: no revenue.
    await createOrder(r, c, {
      createdAt: at,
      status: 'preparing',
      paymentStatus: 'confirmed',
      totalCents: 7000,
    });
    await createOrder(r, c, { createdAt: at, status: 'pending' });
    await createOrder(r, c, { createdAt: at, status: 'cancelled' });
    await createOrder(r, c, { createdAt: at, status: 'rejected' });
    // Yesterday's completed order does not count today.
    await createOrder(r, c, {
      createdAt: new Date('2026-12-07T10:00:00Z'),
      status: 'completed',
      paymentStatus: 'confirmed',
      totalCents: 9900,
    });

    expect(await todayStats(r._id, TZ, NOW)).toEqual({
      totalOrders: 7,
      revenueCents: 2000,
      pending: 1,
      completed: 3,
      cancelledOrRejected: 2,
    });
  });

  it("is scoped to the restaurant and zero when there's nothing", async () => {
    const r = await createRestaurant();
    const other = await createRestaurant();
    const c = await createCustomer();
    await createOrder(other, c, { createdAt: new Date('2026-12-08T06:00:00Z') });
    expect(await todayStats(r._id.toString(), TZ, NOW)).toEqual({
      totalOrders: 0,
      revenueCents: 0,
      pending: 0,
      completed: 0,
      cancelledOrRejected: 0,
    });
  });
});

describe('salesByDay', () => {
  it('zero-fills every day, oldest first, using local dates', async () => {
    const r = await createRestaurant();
    const other = await createRestaurant();
    const c = await createCustomer();
    // 00:30 local 8 Dec → 2026-12-08.
    await createOrder(r, c, {
      createdAt: new Date('2026-12-07T21:30:00Z'),
      status: 'completed',
      paymentStatus: 'confirmed',
      totalCents: 1500,
    });
    // 23:30 local 7 Dec → 2026-12-07.
    await createOrder(r, c, { createdAt: new Date('2026-12-07T20:30:00Z') });
    // 4 Dec, two orders, one counted as revenue.
    await createOrder(r, c, {
      createdAt: new Date('2026-12-04T09:00:00Z'),
      status: 'completed',
      paymentStatus: 'confirmed',
      totalCents: 700,
    });
    await createOrder(r, c, { createdAt: new Date('2026-12-04T10:00:00Z'), status: 'cancelled' });
    // Outside the 7-day window (1 Dec) and another restaurant: ignored.
    await createOrder(r, c, { createdAt: new Date('2026-12-01T09:00:00Z') });
    await createOrder(other, c, { createdAt: new Date('2026-12-08T06:00:00Z') });

    expect(await salesByDay(r._id, 7, TZ, NOW)).toEqual([
      { date: '2026-12-02', orders: 0, revenueCents: 0 },
      { date: '2026-12-03', orders: 0, revenueCents: 0 },
      { date: '2026-12-04', orders: 2, revenueCents: 700 },
      { date: '2026-12-05', orders: 0, revenueCents: 0 },
      { date: '2026-12-06', orders: 0, revenueCents: 0 },
      { date: '2026-12-07', orders: 1, revenueCents: 0 },
      { date: '2026-12-08', orders: 1, revenueCents: 1500 },
    ]);
  });

  it('returns exactly `days` entries ending today', async () => {
    const r = await createRestaurant();
    const one = await salesByDay(r._id, 1, TZ, NOW);
    expect(one).toEqual([{ date: '2026-12-08', orders: 0, revenueCents: 0 }]);
    const month = await salesByDay(r._id, 30, TZ, NOW);
    expect(month).toHaveLength(30);
    expect(month[0].date).toBe('2026-11-09');
    expect(month[29].date).toBe('2026-12-08');
  });

  it('uses the local date for "today" when UTC is still the previous day', async () => {
    const r = await createRestaurant();
    // 22:00 UTC 7 Dec = 01:00 local 8 Dec.
    const lateUtc = new Date('2026-12-07T22:00:00Z');
    const days = await salesByDay(r._id, 2, TZ, lateUtc);
    expect(days.map((d) => d.date)).toEqual(['2026-12-07', '2026-12-08']);
  });
});

describe('recentOrders', () => {
  it('returns the newest orders of this restaurant, populated', async () => {
    const r = await createRestaurant();
    const other = await createRestaurant();
    const c = await createCustomer();
    for (let i = 1; i <= 7; i += 1) {
      await createOrder(r, c, { createdAt: new Date(Date.UTC(2026, 11, i, 9)) });
    }
    await createOrder(other, c, { createdAt: new Date('2026-12-09T09:00:00Z') });

    const orders = await recentOrders(r._id, 5);
    expect(orders).toHaveLength(5);
    expect(orders.map((o) => o.createdAt.getUTCDate())).toEqual([7, 6, 5, 4, 3]);
    expect(orders.every((o) => String(o.restaurant._id) === r.id)).toBe(true);
    expect(orders[0].restaurant.name).toBe(r.name);
    expect(orders[0].customer.name).toBe(c.name);
    expect(orders[0].payment.method).toBe('cash');
  });
});
