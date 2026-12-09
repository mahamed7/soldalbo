// End-to-end API workflows (S4-09): every step goes through HTTP, like the two apps do.
// The admin builds the menu, the customer finds it, orders and pays, the admin processes it,
// and the result shows up in the dashboard, customer list and popular meals.
const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { PASSWORD, createRestaurant, createAdmin } = require('../helpers/factories');

useTestDb();
const app = createApp();
const api = () => request(app);
const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function adminLogin(admin) {
  const res = await api()
    .post('/api/v1/auth/admin/login')
    .send({ identifier: admin.phone, password: PASSWORD });
  expect(res.status).toBe(200);
  return res.body.data.accessToken;
}

async function setUpRestaurant() {
  const restaurant = await createRestaurant({
    name: 'Barwaaqo Kitchen',
    slug: 'barwaaqo-kitchen',
    menuCategories: [],
  });
  const admin = await createAdmin(restaurant);
  const token = await adminLogin(admin);

  const cat = await api()
    .post('/api/v1/admin/menu-categories')
    .set(auth(token))
    .send({ name: 'Rice dishes' });
  expect(cat.status).toBe(201);
  const drinks = await api()
    .post('/api/v1/admin/menu-categories')
    .set(auth(token))
    .send({ name: 'Drinks' });

  const bariis = await api().post('/api/v1/admin/menu-items').set(auth(token)).send({
    name: 'Bariis iskukaris',
    priceCents: 500,
    categoryId: cat.body.data.id,
    description: 'With goat meat',
  });
  expect(bariis.status).toBe(201);
  const juice = await api()
    .post('/api/v1/admin/menu-items')
    .set(auth(token))
    .send({ name: 'Fresh mango juice', priceCents: 150, categoryId: drinks.body.data.id });

  return { restaurant, token, bariisId: bariis.body.data.id, juiceId: juice.body.data.id };
}

describe('customer + admin workflow (ZAAD delivery)', () => {
  it('goes from an empty menu to a completed, paid, rated order', async () => {
    const shop = await setUpRestaurant();

    // Customer signs up and finds the restaurant.
    const reg = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Amina Yusuf', phone: '0634000001', password: 'Secret123' });
    expect(reg.status).toBe(201);
    const customerToken = reg.body.data.accessToken;

    const search = await api().get('/api/v1/search?q=bariis');
    expect(search.body.data.items.map((i) => i.name)).toContain('Bariis iskukaris');
    const menu = await api().get(`/api/v1/restaurants/${shop.restaurant.id}/menu`);
    expect(menu.body.data.categories.map((c) => c.name)).toEqual(['Rice dishes', 'Drinks']);

    const addr = await api()
      .post('/api/v1/me/addresses')
      .set(auth(customerToken))
      .send({ label: 'Home', district: 'Sheikh Osman', landmark: 'Near the main mosque' });
    expect(addr.status).toBe(201);
    expect(addr.body.data.isDefault).toBe(true);

    // Places the order (2× Bariis + 1× juice = $11.50 + $1.00 delivery).
    const placed = await api()
      .post('/api/v1/orders')
      .set(auth(customerToken))
      .set('Idempotency-Key', 'e2e-order-0001')
      .send({
        restaurantId: shop.restaurant.id,
        items: [
          { menuItemId: shop.bariisId, quantity: 2, specialInstructions: 'Extra banana' },
          { menuItemId: shop.juiceId, quantity: 1 },
        ],
        fulfillmentType: 'delivery',
        deliveryAddress: {
          label: 'Home',
          district: 'Sheikh Osman',
          landmark: 'Near the main mosque',
        },
        contact: { name: 'Amina Yusuf', phone: '0634000001' },
        paymentMethod: 'zaad',
      });
    expect(placed.status).toBe(201);
    const order = placed.body.data;
    expect(order.totalCents).toBe(1250);
    expect(order.payment.merchantNumber).toBe('DEMO-ZAAD-1');

    // Pays on the phone, then submits the reference.
    const ref = await api()
      .post(`/api/v1/orders/${order.id}/payment-reference`)
      .set(auth(customerToken))
      .send({ transactionRef: 'ZD8842001', payerPhone: '0634000001' });
    expect(ref.body.data.paymentStatus).toBe('submitted');

    // Admin sees it waiting on the dashboard and in the orders list.
    const dash1 = await api().get('/api/v1/admin/dashboard').set(auth(shop.token));
    expect(dash1.body.data.today).toMatchObject({ totalOrders: 1, pending: 1, revenueCents: 0 });
    const pending = await api().get('/api/v1/admin/orders?status=pending').set(auth(shop.token));
    expect(pending.body.data.orders.map((o) => o.id)).toEqual([order.id]);

    // Admin processes the order.
    const step = (path, body, method = 'post') =>
      api()[method](`/api/v1/admin/orders/${order.id}${path}`).set(auth(shop.token)).send(body);
    expect((await step('/accept', { estimatedReadyMinutes: 30 })).status).toBe(200);
    expect((await step('/status', { status: 'preparing' }, 'patch')).status).toBe(200);
    expect((await step('/status', { status: 'out_for_delivery' }, 'patch')).status).toBe(200);

    // The customer's tracking view follows along.
    const tracking = await api().get(`/api/v1/orders/${order.id}`).set(auth(customerToken));
    expect(tracking.body.data.status).toBe('out_for_delivery');
    expect(tracking.body.data.paymentStatus).toBe('submitted');

    // Admin checks the merchant SMS, confirms, completes.
    const confirm = await api()
      .post(`/api/v1/admin/payments/${order.payment.id}/confirm`)
      .set(auth(shop.token))
      .send({});
    expect(confirm.body.data.status).toBe('confirmed');
    expect((await step('/status', { status: 'completed' }, 'patch')).body.data.status).toBe(
      'completed',
    );

    // Customer rates it.
    const rated = await api()
      .post(`/api/v1/orders/${order.id}/rating`)
      .set(auth(customerToken))
      .send({ rating: 5 });
    expect(rated.status).toBe(200);
    const past = await api().get('/api/v1/orders?scope=past').set(auth(customerToken));
    expect(past.body.data).toHaveLength(1);

    // Everything adds up for the admin and the catalog.
    const dash2 = await api().get('/api/v1/admin/dashboard').set(auth(shop.token));
    expect(dash2.body.data.today).toMatchObject({
      totalOrders: 1,
      completed: 1,
      revenueCents: 1250,
    });
    const customers = await api().get('/api/v1/admin/customers').set(auth(shop.token));
    expect(customers.body.data[0]).toMatchObject({ orderCount: 1, totalSpentCents: 1250 });
    const popular = await api().get('/api/v1/menu-items/popular');
    expect(popular.body.data[0]).toMatchObject({
      name: 'Bariis iskukaris',
      restaurantName: 'Barwaaqo Kitchen',
    });
    const summary = await api().get(`/api/v1/restaurants/${shop.restaurant.id}`);
    expect(summary.body.data.rating).toEqual({ average: 5, count: 1 });
  });
});

describe('customer + admin workflow (cash pickup)', () => {
  it('completes a pickup order once the cash is received at the counter', async () => {
    const shop = await setUpRestaurant();
    const reg = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Faisal Omar', phone: '0634000004', password: 'Secret123' });
    const token = reg.body.data.accessToken;

    const placed = await api()
      .post('/api/v1/orders')
      .set(auth(token))
      .set('Idempotency-Key', 'e2e-order-0005')
      .send({
        restaurantId: shop.restaurant.id,
        items: [{ menuItemId: shop.juiceId, quantity: 4 }],
        fulfillmentType: 'pickup',
        contact: { name: 'Faisal Omar', phone: '0634000004' },
        paymentMethod: 'cash',
      });
    expect(placed.status).toBe(201);
    const order = placed.body.data;
    expect(order).toMatchObject({ totalCents: 600, deliveryFeeCents: 0, paymentStatus: 'pending' });

    const step = (path, body, method = 'patch') =>
      api()[method](`/api/v1/admin/orders/${order.id}${path}`).set(auth(shop.token)).send(body);
    await step('/accept', { estimatedReadyMinutes: 15 }, 'post');
    await step('/status', { status: 'preparing' });
    // Pickup orders cannot go "out for delivery".
    expect((await step('/status', { status: 'out_for_delivery' })).status).toBe(409);
    expect((await step('/status', { status: 'ready_for_pickup' })).status).toBe(200);

    // Completing without confirming the cash is refused; with it, both settle together.
    const early = await step('/status', { status: 'completed' });
    expect(early.status).toBe(422);
    expect(early.body.error.code).toBe('PAYMENT_NOT_CONFIRMED');
    const done = await step('/status', { status: 'completed', confirmCashReceived: true });
    expect(done.body.data).toMatchObject({ status: 'completed', paymentStatus: 'confirmed' });

    const dash = await api().get('/api/v1/admin/dashboard').set(auth(shop.token));
    expect(dash.body.data.today).toMatchObject({ completed: 1, revenueCents: 600 });
  });
});

describe('admin workflow edge cases', () => {
  it('handles a rejected payment, a resubmission and a refund after cancelling', async () => {
    const shop = await setUpRestaurant();
    const reg = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Hodan Ali', phone: '0634000002', password: 'Secret123' });
    const token = reg.body.data.accessToken;

    const placed = await api()
      .post('/api/v1/orders')
      .set(auth(token))
      .set('Idempotency-Key', 'e2e-order-0002')
      .send({
        restaurantId: shop.restaurant.id,
        items: [{ menuItemId: shop.bariisId, quantity: 1 }],
        fulfillmentType: 'pickup',
        contact: { name: 'Hodan Ali', phone: '0634000002' },
        paymentMethod: 'zaad',
      });
    const order = placed.body.data;
    const pay = (path, body) =>
      api()
        .post(`/api/v1/admin/payments/${order.payment.id}${path}`)
        .set(auth(shop.token))
        .send(body);

    await api()
      .post(`/api/v1/orders/${order.id}/payment-reference`)
      .set(auth(token))
      .send({ transactionRef: 'WRONG1', payerPhone: '0634000002' });
    expect(
      (await pay('/reject', { reason: 'Reference not found in our SMS' })).body.data.status,
    ).toBe('rejected');

    const seen = await api().get(`/api/v1/orders/${order.id}`).set(auth(token));
    expect(seen.body.data.payment).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Reference not found in our SMS',
    });

    await api()
      .post(`/api/v1/orders/${order.id}/payment-reference`)
      .set(auth(token))
      .send({ transactionRef: 'ZD5550001', payerPhone: '0634000002' });
    expect((await pay('/confirm', {})).body.data.status).toBe('confirmed');

    // Kitchen runs out after accepting; the order is cancelled and the money returned.
    await api().post(`/api/v1/admin/orders/${order.id}/accept`).set(auth(shop.token)).send({});
    const cancelled = await api()
      .patch(`/api/v1/admin/orders/${order.id}/status`)
      .set(auth(shop.token))
      .send({ status: 'cancelled', reason: 'Ran out of rice' });
    expect(cancelled.body.data.status).toBe('cancelled');
    const refunded = await pay('/mark-refunded', { note: 'Sent back by ZAAD' });
    expect(refunded.body.data.status).toBe('refunded');

    const dash = await api().get('/api/v1/admin/dashboard').set(auth(shop.token));
    expect(dash.body.data.today).toMatchObject({ cancelledOrRejected: 1, revenueCents: 0 });
  });

  it('stops orders for items the admin switched off, and for a closed restaurant', async () => {
    const shop = await setUpRestaurant();
    const reg = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Liban', phone: '0634000003', password: 'Secret123' });
    const token = reg.body.data.accessToken;
    const body = {
      restaurantId: shop.restaurant.id,
      items: [{ menuItemId: shop.bariisId, quantity: 1 }],
      fulfillmentType: 'pickup',
      contact: { name: 'Liban', phone: '0634000003' },
      paymentMethod: 'cash',
    };

    await api()
      .patch(`/api/v1/admin/menu-items/${shop.bariisId}/availability`)
      .set(auth(shop.token))
      .send({ isAvailable: false });
    const off = await api()
      .post('/api/v1/orders')
      .set(auth(token))
      .set('Idempotency-Key', 'e2e-order-0003')
      .send(body);
    expect(off.body.error.code).toBe('ITEM_UNAVAILABLE');

    await api()
      .patch(`/api/v1/admin/menu-items/${shop.bariisId}/availability`)
      .set(auth(shop.token))
      .send({ isAvailable: true });
    await api()
      .patch('/api/v1/admin/restaurant/availability')
      .set(auth(shop.token))
      .send({ isAcceptingOrders: false });
    const closed = await api()
      .post('/api/v1/orders')
      .set(auth(token))
      .set('Idempotency-Key', 'e2e-order-0004')
      .send(body);
    expect(closed.body.error.code).toBe('RESTAURANT_CLOSED');
    const listed = await api().get(`/api/v1/restaurants/${shop.restaurant.id}`);
    expect(listed.body.data.isOpenNow).toBe(false);
  });
});
