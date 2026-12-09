const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { orderBody, placeOrder, newKey } = require('../helpers/orders');
const {
  createRestaurant,
  createMenuItem,
  createCustomer,
  createAdmin,
} = require('../helpers/factories');
const { Order, Payment, MenuItem, Restaurant } = require('../../src/models');

useTestDb();
const app = createApp();

async function setup(restaurantOverrides = {}) {
  const restaurant = await createRestaurant(restaurantOverrides);
  const bariis = await createMenuItem(restaurant, { name: 'Bariis iskukaris', priceCents: 500 });
  const juice = await createMenuItem(restaurant, { name: 'Fresh mango juice', priceCents: 150 });
  const customer = await createCustomer();
  const admin = await createAdmin(restaurant);
  return { restaurant, bariis, juice, customer, admin };
}

describe('POST /orders', () => {
  it('prices the order from the database and creates a pending payment', async () => {
    const { restaurant, bariis, juice, customer } = await setup();
    const body = orderBody(restaurant, [
      [bariis, 2],
      [juice, 1],
    ]);
    body.items[0].priceCents = 1; // ignored
    body.totalCents = 1; // ignored (stripped)

    const res = await placeOrder(app, customer, body);
    expect(res.status).toBe(201);
    const o = res.body.data;
    expect(o.orderNumber).toMatch(/^SD-\d{6}-0001$/);
    expect(o.subtotalCents).toBe(1150);
    expect(o.deliveryFeeCents).toBe(100);
    expect(o.totalCents).toBe(1250);
    expect(o.status).toBe('pending');
    expect(o.items[0]).toMatchObject({
      name: 'Bariis iskukaris',
      unitPriceCents: 500,
      quantity: 2,
      lineTotalCents: 1000,
    });
    expect(o.contact.phone).toBe('+252634000001');
    expect(o.restaurant).toMatchObject({ id: restaurant.id, name: restaurant.name });
    expect(o.payment).toMatchObject({
      method: 'zaad',
      status: 'pending',
      amountCents: 1250,
      merchantNumber: 'DEMO-ZAAD-1',
    });
    expect(o.paymentStatus).toBe('pending');
    expect(o.statusHistory).toHaveLength(1);
    expect(await Payment.countDocuments()).toBe(1);
  });

  it('numbers orders in sequence per day', async () => {
    const { restaurant, bariis, customer } = await setup();
    const a = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    const b = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    expect(a.body.data.orderNumber.slice(-4)).toBe('0001');
    expect(b.body.data.orderNumber.slice(-4)).toBe('0002');
  });

  it('replays the same order for a repeated Idempotency-Key', async () => {
    const { restaurant, bariis, customer } = await setup();
    const key = newKey();
    const first = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]), key);
    const again = await placeOrder(app, customer, orderBody(restaurant, [[bariis, 5]]), key);
    expect(first.status).toBe(201);
    expect(again.status).toBe(200);
    expect(again.body.data.id).toBe(first.body.data.id);
    expect(await Order.countDocuments()).toBe(1);
  });

  it('handles two simultaneous requests with the same key as one order', async () => {
    const { restaurant, bariis, customer } = await setup();
    const key = newKey();
    const [a, b] = await Promise.all([
      placeOrder(app, customer, orderBody(restaurant, [[bariis]]), key),
      placeOrder(app, customer, orderBody(restaurant, [[bariis]]), key),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 201]);
    expect(a.body.data.id).toBe(b.body.data.id);
    expect(await Order.countDocuments()).toBe(1);
    expect(await Payment.countDocuments()).toBe(1);
  });

  it('requires the Idempotency-Key header', async () => {
    const { restaurant, bariis, customer } = await setup();
    const res = await request(app)
      .post('/api/v1/orders')
      .set(bearer(customer))
      .send(orderBody(restaurant, [[bariis]]));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires a delivery address for delivery', async () => {
    const { restaurant, bariis, customer } = await setup();
    const res = await placeOrder(
      app,
      customer,
      orderBody(restaurant, [[bariis]], { deliveryAddress: undefined }),
    );
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('deliveryAddress');
  });

  it('refuses closed restaurants', async () => {
    const { restaurant, bariis, customer } = await setup({ isAcceptingOrders: false });
    const res = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('RESTAURANT_CLOSED');
  });

  it('refuses a fulfillment type or payment method the restaurant does not offer', async () => {
    const { restaurant, bariis, customer } = await setup({
      fulfillment: {
        pickupEnabled: true,
        deliveryEnabled: false,
        deliveryFeeCents: 0,
        minOrderCents: 0,
      },
    });
    const delivery = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    expect(delivery.body.error.code).toBe('FULFILLMENT_NOT_AVAILABLE');

    const edahab = await placeOrder(
      app,
      customer,
      orderBody(restaurant, [[bariis]], {
        fulfillmentType: 'pickup',
        deliveryAddress: undefined,
        paymentMethod: 'edahab',
      }),
    );
    expect(edahab.status).toBe(422);
    expect(edahab.body.error.code).toBe('PAYMENT_METHOD_NOT_AVAILABLE');
  });

  it('lists unavailable, deleted and foreign items', async () => {
    const { restaurant, bariis, customer } = await setup();
    const off = await createMenuItem(restaurant, { isAvailable: false });
    const gone = await createMenuItem(restaurant, { isDeleted: true });
    const other = await createMenuItem(await createRestaurant());
    const res = await placeOrder(
      app,
      customer,
      orderBody(restaurant, [[bariis], [off], [gone], [other]]),
    );
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('ITEM_UNAVAILABLE');
    expect(res.body.error.details.map((d) => d.menuItemId)).toEqual([off.id, gone.id, other.id]);
    expect(await Order.countDocuments()).toBe(0);
  });

  it('enforces the minimum order on the subtotal', async () => {
    const { restaurant, juice, customer } = await setup({
      fulfillment: {
        pickupEnabled: true,
        deliveryEnabled: true,
        deliveryFeeCents: 100,
        minOrderCents: 300,
      },
    });
    const res = await placeOrder(app, customer, orderBody(restaurant, [[juice, 1]]));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('MIN_ORDER_NOT_MET');
  });

  it('rejects quantities over 50 and more than 30 lines', async () => {
    const { restaurant, bariis, customer } = await setup();
    const big = await placeOrder(app, customer, orderBody(restaurant, [[bariis, 51]]));
    expect(big.status).toBe(400);
    const many = await placeOrder(
      app,
      customer,
      orderBody(restaurant, Array(31).fill([bariis, 1])),
    );
    expect(many.status).toBe(400);
  });

  it('is for customers only', async () => {
    const { restaurant, bariis, admin } = await setup();
    const res = await placeOrder(app, admin, orderBody(restaurant, [[bariis]]));
    expect(res.status).toBe(403);
  });
});

describe('customer order views and actions', () => {
  it('shows customers only their own orders', async () => {
    const { restaurant, bariis, customer } = await setup();
    const other = await createCustomer();
    const placed = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    const id = placed.body.data.id;

    const mine = await request(app).get(`/api/v1/orders/${id}`).set(bearer(customer));
    expect(mine.status).toBe(200);
    const theirs = await request(app).get(`/api/v1/orders/${id}`).set(bearer(other));
    expect(theirs.status).toBe(404);
    const bad = await request(app).get('/api/v1/orders/not-an-id').set(bearer(customer));
    expect(bad.status).toBe(404);
  });

  it('lists active and past orders without status history', async () => {
    const { restaurant, bariis, customer } = await setup();
    const a = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    await request(app)
      .post(`/api/v1/orders/${a.body.data.id}/cancel`)
      .set(bearer(customer))
      .send({});

    const active = await request(app).get('/api/v1/orders?scope=active').set(bearer(customer));
    const past = await request(app).get('/api/v1/orders?scope=past').set(bearer(customer));
    expect(active.body.data).toHaveLength(1);
    expect(past.body.data).toHaveLength(1);
    expect(past.body.data[0].status).toBe('cancelled');
    expect(active.body.data[0].statusHistory).toBeUndefined();
    expect(active.body.meta).toMatchObject({ page: 1, total: 1 });
  });

  it('lets the customer cancel only while pending', async () => {
    const { restaurant, bariis, customer, admin } = await setup();
    const a = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    const cancelled = await request(app)
      .post(`/api/v1/orders/${a.body.data.id}/cancel`)
      .set(bearer(customer))
      .send({ reason: 'Ordered by mistake' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data).toMatchObject({
      status: 'cancelled',
      cancellationReason: 'Ordered by mistake',
    });

    const b = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    await request(app)
      .post(`/api/v1/admin/orders/${b.body.data.id}/accept`)
      .set(bearer(admin))
      .send({});
    const late = await request(app)
      .post(`/api/v1/orders/${b.body.data.id}/cancel`)
      .set(bearer(customer))
      .send({});
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe('INVALID_STATUS_TRANSITION');
  });
});

describe('admin order lifecycle', () => {
  async function adminAction(admin, id, path, body = {}, method = 'post') {
    return request(app)[method](`/api/v1/admin/orders/${id}${path}`).set(bearer(admin)).send(body);
  }

  it('runs a ZAAD delivery order from pending to completed', async () => {
    const { restaurant, bariis, juice, customer, admin } = await setup();
    const placed = await placeOrder(
      app,
      customer,
      orderBody(restaurant, [
        [bariis, 2],
        [juice, 1],
      ]),
    );
    const id = placed.body.data.id;

    const accepted = await adminAction(admin, id, '/accept', { estimatedReadyMinutes: 30 });
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.status).toBe('accepted');
    expect(accepted.body.data.customer).toMatchObject({ id: customer.id, name: customer.name });
    const eta = new Date(accepted.body.data.estimatedReadyAt).getTime() - Date.now();
    expect(eta).toBeGreaterThan(29 * 60 * 1000);

    expect((await adminAction(admin, id, '/status', { status: 'preparing' }, 'patch')).status).toBe(
      200,
    );
    const pickup = await adminAction(admin, id, '/status', { status: 'ready_for_pickup' }, 'patch');
    expect(pickup.status).toBe(409);
    expect(
      (await adminAction(admin, id, '/status', { status: 'out_for_delivery' }, 'patch')).status,
    ).toBe(200);

    const early = await adminAction(admin, id, '/status', { status: 'completed' }, 'patch');
    expect(early.status).toBe(422);
    expect(early.body.error.code).toBe('PAYMENT_NOT_CONFIRMED');

    const ref = await request(app)
      .post(`/api/v1/orders/${id}/payment-reference`)
      .set(bearer(customer))
      .send({ transactionRef: 'zd123456', payerPhone: '0634000001' });
    expect(ref.status).toBe(200);
    expect(ref.body.data.paymentStatus).toBe('submitted');
    expect(ref.body.data.payment.transactionRef).toBe('ZD123456');

    const paymentId = ref.body.data.payment.id;
    const confirmed = await request(app)
      .post(`/api/v1/admin/payments/${paymentId}/confirm`)
      .set(bearer(admin))
      .send({ note: 'Seen in merchant SMS' });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.status).toBe('confirmed');

    const done = await adminAction(admin, id, '/status', { status: 'completed' }, 'patch');
    expect(done.status).toBe(200);
    expect(done.body.data).toMatchObject({ status: 'completed', paymentStatus: 'confirmed' });
    expect(done.body.data.statusHistory.map((h) => h.status)).toEqual([
      'pending',
      'accepted',
      'preparing',
      'out_for_delivery',
      'completed',
    ]);
    expect((await MenuItem.findById(bariis._id)).orderCount).toBe(2);

    const rated = await request(app)
      .post(`/api/v1/orders/${id}/rating`)
      .set(bearer(customer))
      .send({ rating: 5 });
    expect(rated.status).toBe(200);
    const again = await request(app)
      .post(`/api/v1/orders/${id}/rating`)
      .set(bearer(customer))
      .send({ rating: 1 });
    expect(again.status).toBe(409);
    const r = await Restaurant.findById(restaurant._id);
    expect(r.rating).toMatchObject({ average: 5, count: 1 });
  });

  it('completes a cash pickup order only when cash is confirmed', async () => {
    const { restaurant, bariis, customer, admin } = await setup();
    const placed = await placeOrder(
      app,
      customer,
      orderBody(restaurant, [[bariis]], {
        fulfillmentType: 'pickup',
        deliveryAddress: undefined,
        paymentMethod: 'cash',
      }),
    );
    const id = placed.body.data.id;
    expect(placed.body.data.deliveryFeeCents).toBe(0);
    expect(placed.body.data.payment.merchantNumber).toBeUndefined();
    await adminAction(admin, id, '/accept');
    await adminAction(admin, id, '/status', { status: 'preparing' }, 'patch');
    await adminAction(admin, id, '/status', { status: 'ready_for_pickup' }, 'patch');

    const noCash = await adminAction(admin, id, '/status', { status: 'completed' }, 'patch');
    expect(noCash.status).toBe(422);
    const done = await adminAction(
      admin,
      id,
      '/status',
      { status: 'completed', confirmCashReceived: true },
      'patch',
    );
    expect(done.status).toBe(200);
    expect(done.body.data.paymentStatus).toBe('confirmed');
  });

  it('needs a reason to reject or cancel', async () => {
    const { restaurant, bariis, customer, admin } = await setup();
    const a = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    expect((await adminAction(admin, a.body.data.id, '/reject', {})).status).toBe(400);
    const rejected = await adminAction(admin, a.body.data.id, '/reject', {
      reason: 'Kitchen closing early',
    });
    expect(rejected.body.data).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Kitchen closing early',
    });

    const b = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    await adminAction(admin, b.body.data.id, '/accept');
    expect(
      (await adminAction(admin, b.body.data.id, '/status', { status: 'cancelled' }, 'patch'))
        .status,
    ).toBe(400);
    const cancelled = await adminAction(
      admin,
      b.body.data.id,
      '/status',
      { status: 'cancelled', reason: 'Out of rice' },
      'patch',
    );
    expect(cancelled.body.data).toMatchObject({
      status: 'cancelled',
      cancellationReason: 'Out of rice',
    });
  });

  it('lets only one of two simultaneous accepts win', async () => {
    const { restaurant, bariis, customer, admin } = await setup();
    const a = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    const results = await Promise.all([
      adminAction(admin, a.body.data.id, '/accept'),
      adminAction(admin, a.body.data.id, '/accept'),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const order = await Order.findById(a.body.data.id);
    expect(order.statusHistory).toHaveLength(2);
  });

  it("returns 404 for another restaurant's order", async () => {
    const { restaurant, bariis, customer } = await setup();
    const otherAdmin = await createAdmin(await createRestaurant());
    const a = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    expect(
      (await request(app).get(`/api/v1/admin/orders/${a.body.data.id}`).set(bearer(otherAdmin)))
        .status,
    ).toBe(404);
    expect((await adminAction(otherAdmin, a.body.data.id, '/accept')).status).toBe(404);
  });

  it('lists with counts, status filters and search', async () => {
    const { restaurant, bariis, customer, admin } = await setup();
    const a = await placeOrder(app, customer, orderBody(restaurant, [[bariis]]));
    await placeOrder(
      app,
      customer,
      orderBody(restaurant, [[bariis]], { contact: { name: 'Hodan', phone: '0634000222' } }),
    );
    await adminAction(admin, a.body.data.id, '/accept');

    const all = await request(app).get('/api/v1/admin/orders').set(bearer(admin));
    expect(all.status).toBe(200);
    expect(all.body.data.orders).toHaveLength(2);
    expect(all.body.data.counts).toMatchObject({ pending: 1, accepted: 1, completed: 0 });
    expect(all.body.meta.total).toBe(2);

    const pending = await request(app)
      .get('/api/v1/admin/orders?status=pending')
      .set(bearer(admin));
    expect(pending.body.data.orders).toHaveLength(1);
    const active = await request(app).get('/api/v1/admin/orders?status=active').set(bearer(admin));
    expect(active.body.data.orders).toHaveLength(2);

    const byPhone = await request(app)
      .get('/api/v1/admin/orders?search=0634000222')
      .set(bearer(admin));
    expect(byPhone.body.data.orders).toHaveLength(1);
    const byNumber = await request(app)
      .get(`/api/v1/admin/orders?search=${a.body.data.orderNumber.toLowerCase()}`)
      .set(bearer(admin));
    expect(byNumber.body.data.orders.map((o) => o.id)).toEqual([a.body.data.id]);

    const unknown = await request(app).get('/api/v1/admin/orders?status=bogus').set(bearer(admin));
    expect(unknown.status).toBe(400);
  });
});
