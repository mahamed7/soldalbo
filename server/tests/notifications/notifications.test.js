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

useTestDb();
const app = createApp();

const inbox = (user) => request(app).get('/api/v1/notifications').set(bearer(user));

/** Notifications are written just after the action answers, so wait for them. */
async function waitFor(user, count) {
  for (let i = 0; i < 50; i += 1) {
    const res = await inbox(user);
    if (res.body.data.notifications.length >= count) return res.body.data;
    await new Promise((r) => setTimeout(r, 40));
  }
  return (await inbox(user)).body.data;
}

async function setup() {
  const restaurant = await createRestaurant({ name: 'Barwaaqo Kitchen' });
  const item = await createMenuItem(restaurant, { priceCents: 500 });
  const customer = await createCustomer();
  const admin = await createAdmin(restaurant);
  const order = (await placeOrder(app, customer, orderBody(restaurant, [[item]]))).body.data;
  return { restaurant, item, customer, admin, order };
}

describe('notifications', () => {
  it('tells the restaurant about a new order and the customer about each step', async () => {
    const { customer, admin, order } = await setup();

    const forAdmin = await waitFor(admin, 1);
    expect(forAdmin.unread).toBe(1);
    expect(forAdmin.notifications[0]).toMatchObject({
      type: 'order_new',
      title: 'New order',
      orderId: order.id,
      orderNumber: order.orderNumber,
      read: false,
    });

    await request(app)
      .post(`/api/v1/admin/orders/${order.id}/accept`)
      .set(bearer(admin))
      .send({ estimatedReadyMinutes: 20 });
    const forCustomer = await waitFor(customer, 1);
    expect(forCustomer.notifications[0]).toMatchObject({
      type: 'order_accepted',
      title: 'Order accepted',
      orderId: order.id,
    });
    expect(forCustomer.notifications[0].body).toMatch(/Barwaaqo Kitchen accepted/);
    // The customer only sees their own; the admin's list did not grow.
    expect(forCustomer.notifications).toHaveLength(1);
    expect((await inbox(admin)).body.data.notifications).toHaveLength(1);
  });

  it('tells the restaurant about a payment to check, and the customer when it is confirmed', async () => {
    const { customer, admin, order } = await setup();
    await request(app)
      .post(`/api/v1/orders/${order.id}/payment-reference`)
      .set(bearer(customer))
      .send({ transactionRef: 'ZD-NOTE-1', payerPhone: '0634000001' });
    const forAdmin = await waitFor(admin, 2);
    expect(forAdmin.notifications[0]).toMatchObject({
      type: 'payment_to_check',
      title: 'Payment to check',
    });

    await request(app)
      .post(`/api/v1/admin/payments/${order.payment.id}/confirm`)
      .set(bearer(admin))
      .send({});
    const forCustomer = await waitFor(customer, 1);
    expect(forCustomer.notifications[0]).toMatchObject({
      type: 'payment_confirmed',
      title: 'Payment received',
    });
  });

  it('tells the restaurant when the customer cancels', async () => {
    const { customer, admin, order } = await setup();
    await request(app)
      .post(`/api/v1/orders/${order.id}/cancel`)
      .set(bearer(customer))
      .send({ reason: 'Ordered by mistake' });
    const forAdmin = await waitFor(admin, 2);
    expect(forAdmin.notifications[0]).toMatchObject({ type: 'order_cancelled' });
    expect(forAdmin.notifications[0].body).toMatch(/Ordered by mistake/);
  });

  it('marks notifications read, and keeps other restaurants and customers out', async () => {
    const { admin } = await setup();
    const other = await setup();
    await waitFor(admin, 1);
    await waitFor(other.admin, 1);

    // Someone else's id is ignored, not marked.
    const theirs = (await inbox(other.admin)).body.data.notifications[0].id;
    const blocked = await request(app)
      .post('/api/v1/notifications/read')
      .set(bearer(admin))
      .send({ ids: [theirs] });
    expect(blocked.status).toBe(200);
    expect((await inbox(other.admin)).body.data.unread).toBe(1);

    const all = await request(app).post('/api/v1/notifications/read').set(bearer(admin)).send({});
    expect(all.body.data.unread).toBe(0);
    expect((await inbox(admin)).body.data.notifications[0].read).toBe(true);
    expect((await inbox(other.customer)).body.data.notifications).toHaveLength(0);
  });

  it('needs a login', async () => {
    expect((await request(app).get('/api/v1/notifications')).status).toBe(401);
  });
});
