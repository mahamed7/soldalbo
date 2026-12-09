const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { createRestaurant, createAdmin, createCustomer } = require('../helpers/factories');
const { Order, Payment } = require('../../src/models');

useTestDb();
const app = createApp();
const api = () => request(app);
const URL = '/api/v1/admin/customers';

let seq = 0;

// Local helper: an order (+ payment) at a given time.
async function createOrder(restaurant, customer, opts = {}) {
  const { status = 'pending', paymentStatus = 'pending', totalCents = 1000, createdAt } = opts;
  seq += 1;
  const order = await Order.create({
    orderNumber: `SD-ACUS-${String(seq).padStart(4, '0')}`,
    customer: customer._id,
    restaurant: restaurant._id,
    idempotencyKey: `admin-cust-key-${seq}`,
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

async function setup() {
  const restaurant = await createRestaurant();
  const admin = await createAdmin(restaurant);
  const other = await createRestaurant();
  const otherAdmin = await createAdmin(other);
  const amina = await createCustomer({ name: 'Amina Yusuf', email: 'amina@example.test' });
  const khadar = await createCustomer({ name: 'Khadar Ali' });
  const theirs = await createCustomer({ name: 'Their Customer' });

  await createOrder(restaurant, amina, {
    status: 'completed',
    paymentStatus: 'confirmed',
    totalCents: 1200,
    createdAt: new Date('2026-12-01T09:00:00Z'),
  });
  await createOrder(restaurant, amina, {
    status: 'rejected',
    totalCents: 3000,
    createdAt: new Date('2026-12-02T09:00:00Z'),
  });
  await createOrder(restaurant, khadar, {
    status: 'pending',
    totalCents: 500,
    createdAt: new Date('2026-12-03T09:00:00Z'),
  });
  await createOrder(other, amina, {
    status: 'completed',
    paymentStatus: 'confirmed',
    totalCents: 9900,
    createdAt: new Date('2026-12-04T09:00:00Z'),
  });
  await createOrder(other, theirs, { status: 'pending' });

  return {
    restaurant,
    auth: bearer(admin),
    other,
    otherAuth: bearer(otherAdmin),
    amina,
    khadar,
    theirs,
  };
}

describe('GET /admin/customers', () => {
  it('lists customers with at least one order here, with pagination meta', async () => {
    const { auth, amina, khadar } = await setup();
    const res = await api().get(URL).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 });
    expect(res.body.data).toEqual([
      {
        customer: { id: khadar.id, name: 'Khadar Ali', phone: khadar.phone },
        orderCount: 1,
        totalSpentCents: 0,
        lastOrderAt: '2026-12-03T09:00:00.000Z',
      },
      {
        customer: {
          id: amina.id,
          name: 'Amina Yusuf',
          phone: amina.phone,
          email: 'amina@example.test',
        },
        orderCount: 2,
        totalSpentCents: 1200,
        lastOrderAt: '2026-12-02T09:00:00.000Z',
      },
    ]);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|addresses/);
  });

  it('searches by name or phone and paginates', async () => {
    const { auth, khadar } = await setup();
    const byName = await api().get(`${URL}?search=AMINA`).set(auth);
    expect(byName.body.data.map((c) => c.customer.name)).toEqual(['Amina Yusuf']);
    expect(byName.body.meta.total).toBe(1);

    const byPhone = await api()
      .get(`${URL}?search=${encodeURIComponent(khadar.phone)}`)
      .set(auth);
    expect(byPhone.body.data.map((c) => c.customer.name)).toEqual(['Khadar Ali']);

    const notHere = await api().get(`${URL}?search=Their`).set(auth);
    expect(notHere.body.data).toEqual([]);

    const page2 = await api().get(`${URL}?page=2&limit=1`).set(auth);
    expect(page2.body.meta).toEqual({ page: 2, limit: 1, total: 2, totalPages: 2 });
    expect(page2.body.data.map((c) => c.customer.name)).toEqual(['Amina Yusuf']);

    expect((await api().get(`${URL}?limit=51`).set(auth)).status).toBe(400);
  });

  it('is admin-only', async () => {
    expect((await api().get(URL)).status).toBe(401);
    const customer = await createCustomer();
    expect((await api().get(URL).set(bearer(customer))).status).toBe(403);
  });
});

describe('GET /admin/customers/:customerId', () => {
  it("returns the customer, stats and this restaurant's orders only", async () => {
    const { restaurant, auth, amina } = await setup();
    const res = await api().get(`${URL}/${amina.id}`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.customer).toEqual({
      id: amina.id,
      name: 'Amina Yusuf',
      phone: amina.phone,
      email: 'amina@example.test',
    });
    expect(res.body.data.stats).toEqual({
      orderCount: 2,
      totalSpentCents: 1200,
      lastOrderAt: '2026-12-02T09:00:00.000Z',
    });
    const { orders } = res.body.data;
    expect(orders.map((o) => o.totalCents)).toEqual([3000, 1200]);
    expect(orders.every((o) => o.restaurant.id === restaurant.id)).toBe(true);
    expect(orders[0]).toMatchObject({ status: 'rejected', customer: { id: amina.id } });
    expect(orders[0].statusHistory).toBeUndefined();
  });

  it('is 404 for a customer who never ordered here, unknown and malformed ids', async () => {
    const { auth, theirs } = await setup();
    const loner = await createCustomer();
    for (const id of [theirs.id, loner.id, new mongoose.Types.ObjectId().toString(), 'xyz']) {
      const res = await api().get(`${URL}/${id}`).set(auth);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    }
  });

  it("tenant isolation: restaurant B's admin sees only B's view of a shared customer", async () => {
    const { otherAuth, amina, khadar } = await setup();
    const res = await api().get(`${URL}/${amina.id}`).set(otherAuth);
    expect(res.status).toBe(200);
    expect(res.body.data.stats).toEqual({
      orderCount: 1,
      totalSpentCents: 9900,
      lastOrderAt: '2026-12-04T09:00:00.000Z',
    });
    expect(res.body.data.orders).toHaveLength(1);

    expect((await api().get(`${URL}/${khadar.id}`).set(otherAuth)).status).toBe(404);
  });
});
