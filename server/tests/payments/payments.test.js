const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { orderBody, placeOrder } = require('../helpers/orders');
const {
  createRestaurant,
  createMenuItem,
  createCustomer,
  createAdmin,
} = require('../helpers/factories');
const { Payment } = require('../../src/models');

useTestDb();
const app = createApp();

async function setup() {
  const restaurant = await createRestaurant();
  const item = await createMenuItem(restaurant, { priceCents: 500 });
  const customer = await createCustomer();
  const admin = await createAdmin(restaurant);
  return { restaurant, item, customer, admin };
}

const submitRef = (customer, orderId, transactionRef, payerPhone = '0634000001') =>
  request(app)
    .post(`/api/v1/orders/${orderId}/payment-reference`)
    .set(bearer(customer))
    .send({ transactionRef, payerPhone });

const adminPost = (admin, path, body = {}) =>
  request(app).post(`/api/v1/admin/payments${path}`).set(bearer(admin)).send(body);

describe('payment references', () => {
  it('stops one reference from paying two orders, until it is rejected', async () => {
    const { restaurant, item, customer, admin } = await setup();
    const a = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
    const b = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;

    expect((await submitRef(customer, a.id, 'ZD-777')).status).toBe(200);
    const dup = await submitRef(customer, b.id, 'zd-777');
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('CONFLICT');

    // Rejected → the reference is free again, and the customer may resubmit.
    const rejected = await adminPost(admin, `/${a.payment.id}/reject`, {
      reason: 'Not in our SMS',
    });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Not in our SMS',
    });
    expect((await submitRef(customer, b.id, 'ZD-777')).status).toBe(200);
    const resubmit = await submitRef(customer, a.id, 'ZD-778');
    expect(resubmit.status).toBe(200);
    expect(resubmit.body.data.paymentStatus).toBe('submitted');

    const detail = await request(app)
      .get(`/api/v1/admin/payments/${a.payment.id}`)
      .set(bearer(admin));
    expect(detail.body.data.attempts.map((x) => x.result)).toEqual(['rejected', 'submitted']);
    expect(detail.body.data.order).toMatchObject({ id: a.id, orderNumber: a.orderNumber });
  });

  it('refuses references for cash orders, twice-submitted payments and closed orders', async () => {
    const { restaurant, item, customer } = await setup();
    const cash = (
      await placeOrder(app, customer, orderBody(restaurant, [[item]], { paymentMethod: 'cash' }))
    ).body.data;
    expect((await submitRef(customer, cash.id, 'ZD-100')).status).toBe(409);

    const z = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
    await submitRef(customer, z.id, 'ZD-101');
    expect((await submitRef(customer, z.id, 'ZD-102')).status).toBe(409);

    const c = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
    await request(app).post(`/api/v1/orders/${c.id}/cancel`).set(bearer(customer)).send({});
    expect((await submitRef(customer, c.id, 'ZD-103')).status).toBe(409);
  });

  it("does not let a customer submit for someone else's order", async () => {
    const { restaurant, item, customer } = await setup();
    const o = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
    const other = await createCustomer();
    expect((await submitRef(other, o.id, 'ZD-200')).status).toBe(404);
  });

  it('validates the reference format', async () => {
    const { restaurant, item, customer } = await setup();
    const o = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
    expect((await submitRef(customer, o.id, 'a b')).status).toBe(400);
    expect((await submitRef(customer, o.id, 'ZD-300', '123')).status).toBe(400);
  });
});

describe('admin payment actions', () => {
  it('confirms only submitted wallet payments, and never another restaurant’s', async () => {
    const { restaurant, item, customer, admin } = await setup();
    const o = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
    expect((await adminPost(admin, `/${o.payment.id}/confirm`)).status).toBe(409);

    await submitRef(customer, o.id, 'ZD-400');
    const otherAdmin = await createAdmin(await createRestaurant());
    expect((await adminPost(otherAdmin, `/${o.payment.id}/confirm`)).status).toBe(404);

    const ok = await adminPost(admin, `/${o.payment.id}/confirm`, { note: 'Checked' });
    expect(ok.body.data).toMatchObject({ status: 'confirmed', reviewNote: 'Checked' });
    const order = await request(app).get(`/api/v1/orders/${o.id}`).set(bearer(customer));
    expect(order.body.data.paymentStatus).toBe('confirmed');
  });

  it('confirms cash only once the order is handed over', async () => {
    const { restaurant, item, customer, admin } = await setup();
    const o = (
      await placeOrder(app, customer, orderBody(restaurant, [[item]], { paymentMethod: 'cash' }))
    ).body.data;
    expect((await adminPost(admin, `/${o.payment.id}/confirm`)).status).toBe(409);

    const act = (path, body, method = 'post') =>
      request(app)[method](`/api/v1/admin/orders/${o.id}${path}`).set(bearer(admin)).send(body);
    await act('/accept', {});
    await act('/status', { status: 'preparing' }, 'patch');
    await act('/status', { status: 'out_for_delivery' }, 'patch');
    expect((await adminPost(admin, `/${o.payment.id}/confirm`)).body.data.status).toBe('confirmed');
  });

  it('marks refunds only for confirmed payments of rejected or cancelled orders', async () => {
    const { restaurant, item, customer, admin } = await setup();
    const o = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
    await submitRef(customer, o.id, 'ZD-500');
    await adminPost(admin, `/${o.payment.id}/confirm`);
    expect(
      (await adminPost(admin, `/${o.payment.id}/mark-refunded`, { note: 'Sent back via ZAAD' }))
        .status,
    ).toBe(409);

    await request(app)
      .post(`/api/v1/admin/orders/${o.id}/reject`)
      .set(bearer(admin))
      .send({ reason: 'Out of stock' });
    expect((await adminPost(admin, `/${o.payment.id}/mark-refunded`, {})).status).toBe(400);
    const refunded = await adminPost(admin, `/${o.payment.id}/mark-refunded`, {
      note: 'Sent back via ZAAD',
    });
    expect(refunded.status).toBe(200);
    expect(refunded.body.data.status).toBe('refunded');
    expect((await Payment.findById(o.payment.id)).refActive).toBe(true);
  });

  it('lists payments with filters, scoped to the restaurant', async () => {
    const { restaurant, item, customer, admin } = await setup();
    const a = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
    await placeOrder(app, customer, orderBody(restaurant, [[item]], { paymentMethod: 'cash' }));
    await submitRef(customer, a.id, 'ZD-600');

    const other = await setup();
    await placeOrder(app, other.customer, orderBody(other.restaurant, [[other.item]]));

    const all = await request(app).get('/api/v1/admin/payments').set(bearer(admin));
    expect(all.body.data).toHaveLength(2);
    expect(all.body.data[0].order.customer).toMatchObject({ name: customer.name });
    const submitted = await request(app)
      .get('/api/v1/admin/payments?status=submitted')
      .set(bearer(admin));
    expect(submitted.body.data.map((p) => p.orderNumber)).toEqual([a.orderNumber]);
    const cash = await request(app).get('/api/v1/admin/payments?method=cash').set(bearer(admin));
    expect(cash.body.data).toHaveLength(1);
  });
});
