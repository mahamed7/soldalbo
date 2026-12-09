const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { createRestaurant, createAdmin, createCustomer } = require('../helpers/factories');
const { Order, Payment } = require('../../src/models');
const { zonedParts } = require('../../src/utils/time');
const { shiftDate } = require('../../src/queries/dashboard.queries');

useTestDb();
const app = createApp();
const api = () => request(app);
const URL = '/api/v1/admin/dashboard';
const TZ = 'Africa/Mogadishu';

let seq = 0;

// Local helper: an order (+ payment) at a given time.
async function createOrder(restaurant, customer, opts = {}) {
  const { status = 'pending', paymentStatus = 'pending', totalCents = 1000, createdAt } = opts;
  seq += 1;
  const order = await Order.create({
    orderNumber: `SD-DASH-${String(seq).padStart(4, '0')}`,
    customer: customer._id,
    restaurant: restaurant._id,
    idempotencyKey: `dashboard-key-${seq}`,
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
    paymentMethod: 'cash',
    paymentStatus,
  });
  const payment = await Payment.create({
    order: order._id,
    restaurant: restaurant._id,
    customer: customer._id,
    method: 'cash',
    amountCents: totalCents,
    status: paymentStatus,
  });
  const set = { payment: payment._id };
  if (createdAt) set.createdAt = createdAt;
  await Order.collection.updateOne({ _id: order._id }, { $set: set });
  return order;
}

// Start of today in Africa/Mogadishu (UTC+3, no DST).
function localMidnight(now = new Date()) {
  return new Date(`${zonedParts(now, TZ).date}T00:00:00+03:00`);
}

async function setup() {
  const restaurant = await createRestaurant();
  const admin = await createAdmin(restaurant);
  const other = await createRestaurant();
  const customer = await createCustomer();
  return { restaurant, auth: bearer(admin), other, customer };
}

describe('GET /admin/dashboard', () => {
  it('returns zeros and 7 zero-filled days for a new restaurant', async () => {
    const { auth } = await setup();
    const res = await api().get(URL).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.today).toEqual({
      totalOrders: 0,
      revenueCents: 0,
      pending: 0,
      completed: 0,
      cancelledOrRejected: 0,
    });
    const today = zonedParts(new Date(), TZ).date;
    expect(res.body.data.salesByDay).toHaveLength(7);
    expect(res.body.data.salesByDay[0]).toEqual({
      date: shiftDate(today, -6),
      orders: 0,
      revenueCents: 0,
    });
    expect(res.body.data.salesByDay[6].date).toBe(today);
    expect(res.body.data.recentOrders).toEqual([]);
  });

  it('uses the restaurant-local day boundary and the revenue rule', async () => {
    const { restaurant, auth, other, customer } = await setup();
    const midnight = localMidnight();
    const justAfter = new Date(midnight.getTime() + 60 * 1000);
    const justBefore = new Date(midnight.getTime() - 60 * 1000);

    await createOrder(restaurant, customer, {
      createdAt: justAfter,
      status: 'completed',
      paymentStatus: 'confirmed',
      totalCents: 1500,
    });
    await createOrder(restaurant, customer, {
      createdAt: justAfter,
      status: 'completed',
      paymentStatus: 'submitted',
      totalCents: 4000,
    });
    await createOrder(restaurant, customer, { createdAt: justAfter, status: 'rejected' });
    await createOrder(restaurant, customer, { createdAt: justAfter, status: 'pending' });
    // One minute before local midnight: yesterday.
    await createOrder(restaurant, customer, {
      createdAt: justBefore,
      status: 'completed',
      paymentStatus: 'confirmed',
      totalCents: 900,
    });
    await createOrder(other, customer, {
      createdAt: justAfter,
      status: 'completed',
      paymentStatus: 'confirmed',
      totalCents: 7777,
    });

    const res = await api().get(`${URL}?days=3`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.today).toEqual({
      totalOrders: 4,
      revenueCents: 1500,
      pending: 1,
      completed: 2,
      cancelledOrRejected: 1,
    });

    const today = zonedParts(new Date(), TZ).date;
    expect(res.body.data.salesByDay).toEqual([
      { date: shiftDate(today, -2), orders: 0, revenueCents: 0 },
      { date: shiftDate(today, -1), orders: 1, revenueCents: 900 },
      { date: today, orders: 4, revenueCents: 1500 },
    ]);
  });

  it('returns the 5 newest orders of this restaurant as admin summaries', async () => {
    const { restaurant, auth, other, customer } = await setup();
    const base = Date.now() - 10 * 60 * 1000;
    for (let i = 0; i < 6; i += 1) {
      await createOrder(restaurant, customer, {
        createdAt: new Date(base + i * 1000),
        totalCents: 100 * (i + 1),
      });
    }
    await createOrder(other, customer, { createdAt: new Date(base + 60 * 1000) });

    const res = await api().get(URL).set(auth);
    const recent = res.body.data.recentOrders;
    expect(recent).toHaveLength(5);
    expect(recent.map((o) => o.totalCents)).toEqual([600, 500, 400, 300, 200]);
    expect(recent[0]).toMatchObject({
      restaurant: { id: restaurant.id, name: restaurant.name },
      customer: { id: customer.id, name: customer.name, phone: customer.phone },
      payment: { method: 'cash', status: 'pending', attempts: [] },
      status: 'pending',
    });
    expect(recent[0].statusHistory).toBeUndefined();
  });

  it('validates days (1–30)', async () => {
    const { auth } = await setup();
    for (const days of ['0', '31', 'abc', '2.5']) {
      const res = await api().get(`${URL}?days=${days}`).set(auth);
      expect(res.status).toBe(400);
    }
    const max = await api().get(`${URL}?days=30`).set(auth);
    expect(max.body.data.salesByDay).toHaveLength(30);
  });

  it('is admin-only', async () => {
    expect((await api().get(URL)).status).toBe(401);
    const customer = await createCustomer();
    const res = await api().get(URL).set(bearer(customer));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});
