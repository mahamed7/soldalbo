const mongoose = require('mongoose');
const { useTestDb } = require('../helpers/db');
const { createRestaurant, createCustomer } = require('../helpers/factories');
const { Order, Payment } = require('../../src/models');
const {
  restaurantCustomers,
  customerStatsForRestaurant,
  customerHistoryForRestaurant,
} = require('../../src/queries/customer.queries');

useTestDb();

let seq = 0;

// Local helper: an order (+ payment) at a fixed time.
async function createOrder(restaurant, customer, opts = {}) {
  const { status = 'pending', paymentStatus = 'pending', totalCents = 1000, createdAt } = opts;
  seq += 1;
  const order = await Order.create({
    orderNumber: `SD-CUST-${String(seq).padStart(4, '0')}`,
    customer: customer._id,
    restaurant: restaurant._id,
    idempotencyKey: `cust-key-${seq}`,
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

async function fixture() {
  const r = await createRestaurant();
  const other = await createRestaurant();
  const amina = await createCustomer({ name: 'Amina Yusuf', email: 'amina@example.test' });
  const khadar = await createCustomer({ name: 'Khadar Ali' });
  const nobody = await createCustomer({ name: 'Never Ordered' });
  const elsewhere = await createCustomer({ name: 'Other Place Only' });

  await createOrder(r, amina, {
    status: 'completed',
    totalCents: 1200,
    createdAt: new Date('2026-12-01T09:00:00Z'),
  });
  await createOrder(r, amina, {
    status: 'completed',
    totalCents: 800,
    createdAt: new Date('2026-12-03T09:00:00Z'),
  });
  await createOrder(r, amina, {
    status: 'cancelled',
    totalCents: 5000,
    createdAt: new Date('2026-12-04T09:00:00Z'),
  });
  await createOrder(r, khadar, {
    status: 'pending',
    totalCents: 600,
    createdAt: new Date('2026-12-05T09:00:00Z'),
  });
  // Orders at the other restaurant never count here.
  await createOrder(other, amina, {
    status: 'completed',
    totalCents: 9900,
    createdAt: new Date('2026-12-06T09:00:00Z'),
  });
  await createOrder(other, elsewhere, { status: 'completed', totalCents: 9900 });

  return { r, other, amina, khadar, nobody, elsewhere };
}

describe('restaurantCustomers', () => {
  it('lists only customers who ordered here, with stats for this restaurant', async () => {
    const { r, amina, khadar } = await fixture();
    const { items, total } = await restaurantCustomers(r._id);
    expect(total).toBe(2);
    expect(items).toEqual([
      {
        customer: { id: khadar.id, name: 'Khadar Ali', phone: khadar.phone, email: undefined },
        orderCount: 1,
        totalSpentCents: 0,
        lastOrderAt: new Date('2026-12-05T09:00:00Z'),
      },
      {
        customer: {
          id: amina.id,
          name: 'Amina Yusuf',
          phone: amina.phone,
          email: 'amina@example.test',
        },
        orderCount: 3,
        totalSpentCents: 2000,
        lastOrderAt: new Date('2026-12-04T09:00:00Z'),
      },
    ]);
  });

  it('searches by name or phone, escaping regex characters', async () => {
    const { r, amina, khadar } = await fixture();
    expect(
      (await restaurantCustomers(r._id, { search: 'amina' })).items.map((i) => i.customer.id),
    ).toEqual([amina.id]);
    expect(
      (await restaurantCustomers(r._id, { search: khadar.phone.slice(-6) })).items.map(
        (i) => i.customer.id,
      ),
    ).toEqual([khadar.id]);
    // Local format "0" + national number finds the normalized phone.
    const local = `0${khadar.phone.slice(4)}`;
    expect(
      (await restaurantCustomers(r._id, { search: local })).items.map((i) => i.customer.id),
    ).toEqual([khadar.id]);
    expect((await restaurantCustomers(r._id, { search: '.*' })).total).toBe(0);
    expect((await restaurantCustomers(r._id, { search: 'Other Place' })).total).toBe(0);
  });

  it('paginates', async () => {
    const { r } = await fixture();
    const p1 = await restaurantCustomers(r._id, { page: 1, limit: 1 });
    const p2 = await restaurantCustomers(r._id, { page: 2, limit: 1 });
    const p3 = await restaurantCustomers(r._id, { page: 3, limit: 1 });
    expect(p1.total).toBe(2);
    expect(p1.items[0].customer.name).toBe('Khadar Ali');
    expect(p2.items[0].customer.name).toBe('Amina Yusuf');
    expect(p3.items).toEqual([]);
  });
});

describe('customerStatsForRestaurant / customerHistoryForRestaurant', () => {
  it('returns stats and orders for this restaurant only', async () => {
    const { r, amina, nobody } = await fixture();
    expect(await customerStatsForRestaurant(r._id, amina._id)).toEqual({
      orderCount: 3,
      totalSpentCents: 2000,
      lastOrderAt: new Date('2026-12-04T09:00:00Z'),
    });
    expect(await customerStatsForRestaurant(r._id, nobody._id)).toBeNull();

    const orders = await customerHistoryForRestaurant(r._id, amina._id);
    expect(orders).toHaveLength(3);
    expect(orders.map((o) => o.totalCents)).toEqual([5000, 800, 1200]);
    expect(orders.every((o) => String(o.restaurant._id) === r.id)).toBe(true);
    expect(orders[0].customer.name).toBe('Amina Yusuf');

    expect(await customerHistoryForRestaurant(r._id, amina._id, { limit: 2 })).toHaveLength(2);
  });
});
