// Security suite: SYSTEM_ARCHITECTURE §9 (S-1…S-12). Covers the auth, order and payment
// endpoints; the admin and catalog suites cover tenant isolation for their own routes.
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { orderBody, placeOrder } = require('../helpers/orders');
const {
  PASSWORD,
  createRestaurant,
  createMenuItem,
  createCustomer,
  createAdmin,
} = require('../helpers/factories');
const { User } = require('../../src/models');

useTestDb();
const app = createApp();

describe('S-1 / S-11 input validation and injection', () => {
  it('rejects query-operator objects instead of passing them to MongoDB', async () => {
    await createCustomer({ phone: '+252634000010' });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ identifier: { $gt: '' }, password: { $ne: null } });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('strips unknown fields such as role and restaurant on register', async () => {
    const restaurant = await createRestaurant();
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Mallory',
      phone: '0634000011',
      password: 'Secret123',
      role: 'admin',
      restaurant: restaurant.id,
      isActive: false,
    });
    expect(res.status).toBe(201);
    const user = await User.findById(res.body.data.user.id);
    expect(user.role).toBe('customer');
    expect(user.restaurant).toBeUndefined();
    expect(user.isActive).toBe(true);
  });

  it('ignores client prices and totals on orders (S-6)', async () => {
    const restaurant = await createRestaurant();
    const item = await createMenuItem(restaurant, { priceCents: 900 });
    const customer = await createCustomer();
    const body = orderBody(restaurant, [[item, 1]], {
      subtotalCents: 1,
      totalCents: 1,
      deliveryFeeCents: 0,
      status: 'completed',
      paymentStatus: 'confirmed',
    });
    const res = await placeOrder(app, customer, body);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      totalCents: 1000,
      status: 'pending',
      paymentStatus: 'pending',
    });
  });
});

describe('S-2 / S-10 secrets never leave the server', () => {
  it('never returns password hashes or token hashes', async () => {
    const restaurant = await createRestaurant();
    const admin = await createAdmin(restaurant);
    const res = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ identifier: admin.phone, password: PASSWORD });
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/passwordHash|tokenHash|codeHash|\$2[aby]\$/);
  });

  it('hides internals in error responses', async () => {
    const res = await request(app)
      .get('/api/v1/orders/123')
      .set(bearer(await createCustomer()));
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toMatch(/stack|CastError|mongoose/i);
  });
});

describe('S-4 / S-5 access control', () => {
  it('rejects tokens signed with another secret, or with a forged role', async () => {
    const customer = await createCustomer();
    const forged = jwt.sign(
      { sub: customer.id, role: 'customer' },
      'some-other-secret-value-123456',
    );
    const res1 = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${forged}`);
    expect(res1.status).toBe(401);

    const promoted = jwt.sign({ sub: customer.id, role: 'admin' }, process.env.JWT_ACCESS_SECRET);
    const res2 = await request(app)
      .get('/api/v1/admin/orders')
      .set('Authorization', `Bearer ${promoted}`);
    expect(res2.status).toBe(401);
  });

  it('rejects the "none" algorithm', async () => {
    const customer = await createCustomer();
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ sub: customer.id, role: 'customer' })).toString(
      'base64url',
    );
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${header}.${payload}.`);
    expect(res.status).toBe(401);
  });

  it('blocks customers from every admin route', async () => {
    const customer = await createCustomer();
    for (const path of [
      '/admin/orders',
      '/admin/payments',
      '/admin/dashboard',
      '/admin/restaurant',
    ]) {
      const res = await request(app).get(`/api/v1${path}`).set(bearer(customer));
      expect(res.status).toBe(403);
    }
  });

  it('blocks deactivated users immediately, even with a valid token', async () => {
    const customer = await createCustomer();
    const headers = bearer(customer);
    await User.updateOne({ _id: customer._id }, { isActive: false });
    const res = await request(app).get('/api/v1/orders').set(headers);
    expect(res.status).toBe(401);
  });

  it("keeps customers out of each other's orders and payments", async () => {
    const restaurant = await createRestaurant();
    const item = await createMenuItem(restaurant);
    const amina = await createCustomer();
    const mallory = await createCustomer();
    const order = (await placeOrder(app, amina, orderBody(restaurant, [[item]]))).body.data;
    for (const [method, path, body] of [
      ['get', '', undefined],
      ['post', '/cancel', {}],
      ['post', '/payment-reference', { transactionRef: 'ZD-999', payerPhone: '0634000099' }],
      ['post', '/rating', { rating: 1 }],
    ]) {
      const res = await request(app)
        [method](`/api/v1/orders/${order.id}${path}`)
        .set(bearer(mallory))
        .send(body);
      expect(res.status).toBe(404);
    }
  });
});

describe('S-7 transport hardening', () => {
  it('sends security headers and hides the framework', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('refuses JSON bodies over 100 kb', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ identifier: 'x'.repeat(120 * 1024), password: 'y' }));
    expect(res.status).toBe(413);
  });
});

describe('S-9 generic auth answers', () => {
  it('answers forgot-password the same way for known and unknown accounts', async () => {
    const customer = await createCustomer();
    const known = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ identifier: customer.phone });
    const unknown = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ identifier: '0639999990' });
    expect(known.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
  });
});
