const express = require('express');
const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { createRestaurant, createCustomer, createAdmin } = require('../helpers/factories');
const authenticate = require('../../src/middleware/authenticate');
const requireRole = require('../../src/middleware/requireRole');
const scopeRestaurant = require('../../src/middleware/scopeRestaurant');
const errorHandler = require('../../src/middleware/errorHandler');
const { normalizePhone } = require('../../src/utils/phone');
const { isOpenNow, orderDateKey } = require('../../src/utils/time');
const { Order, Restaurant } = require('../../src/models');

useTestDb();

describe('app basics', () => {
  const app = createApp();

  it('GET /api/v1/health reports the database', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: 'ok', db: 'up' } });
  });

  it('unknown routes use the error envelope', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  it('rejects broken JSON with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"identifier":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('payment webhooks are not live until the owner configures a provider', async () => {
    const res = await request(app).post('/api/v1/webhooks/payments/zaad').send({});
    expect(res.status).toBe(501);
  });
});

describe('authorization chain', () => {
  const app = express();
  app.get('/admin-thing', authenticate, requireRole('admin'), scopeRestaurant, (req, res) =>
    res.json({ restaurantId: String(req.restaurantId) }),
  );
  app.use(errorHandler);

  it('admins get their own restaurant id', async () => {
    const restaurant = await createRestaurant();
    const admin = await createAdmin(restaurant);
    const res = await request(app).get('/admin-thing').set(bearer(admin));
    expect(res.status).toBe(200);
    expect(res.body.restaurantId).toBe(restaurant.id);
  });

  it('customers get 403 FORBIDDEN', async () => {
    const customer = await createCustomer();
    const res = await request(app).get('/admin-thing').set(bearer(customer));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('utils', () => {
  it('normalizes Somaliland phone formats', () => {
    expect(normalizePhone('063 400 0001')).toBe('+252634000001');
    expect(normalizePhone('634000001')).toBe('+252634000001');
    expect(normalizePhone('+252634000001')).toBe('+252634000001');
    expect(normalizePhone('00252634000001')).toBe('+252634000001');
    expect(normalizePhone('12')).toBeNull();
    expect(normalizePhone('abc')).toBeNull();
  });

  it('isOpenNow handles normal hours, past-midnight hours and the manual toggle', () => {
    // 2026-12-08 is a Tuesday (day 2). 20:00 UTC = 23:00 in Africa/Mogadishu (UTC+3).
    const at2300 = new Date('2026-12-08T20:00:00Z');
    const at0030 = new Date('2026-12-08T21:30:00Z'); // 00:30 Wednesday local
    const days = (open, close) =>
      [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open, close, closed: false }));

    expect(
      isOpenNow({ isAcceptingOrders: true, openingHours: days('08:00', '22:00') }, at2300),
    ).toBe(false);
    expect(
      isOpenNow({ isAcceptingOrders: true, openingHours: days('16:00', '01:00') }, at2300),
    ).toBe(true);
    expect(
      isOpenNow({ isAcceptingOrders: true, openingHours: days('16:00', '01:00') }, at0030),
    ).toBe(true);
    expect(
      isOpenNow({ isAcceptingOrders: false, openingHours: days('00:00', '00:00') }, at2300),
    ).toBe(false);
  });

  it('order date keys use the restaurant time zone', () => {
    expect(orderDateKey(new Date('2026-12-08T22:30:00Z'))).toBe('261209');
  });
});

describe('models', () => {
  it('restaurant needs pickup or delivery, and a merchant number for enabled wallets', async () => {
    const r = new Restaurant({
      name: 'Bad',
      slug: 'bad',
      cuisines: ['somali'],
      phone: '+252634100099',
      openingHours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day })),
      fulfillment: { pickupEnabled: false, deliveryEnabled: false },
      paymentMethods: { zaad: { enabled: true }, cash: { enabled: false } },
    });
    const err = await r.validate().catch((e) => e);
    expect(err.errors.fulfillment).toBeDefined();
    expect(err.errors['paymentMethods.zaad.merchantNumber']).toBeDefined();
  });

  it('order total must equal subtotal plus delivery fee', async () => {
    const o = new Order({
      orderNumber: 'SD-261208-0001',
      customer: '665f00000000000000000001',
      restaurant: '665f00000000000000000002',
      idempotencyKey: 'abcdefgh',
      items: [
        {
          menuItem: '665f00000000000000000003',
          name: 'x',
          unitPriceCents: 500,
          quantity: 1,
          lineTotalCents: 500,
        },
      ],
      subtotalCents: 500,
      deliveryFeeCents: 0,
      totalCents: 600,
      fulfillmentType: 'pickup',
      contact: { name: 'A', phone: '+252634000001' },
      paymentMethod: 'cash',
    });
    const err = await o.validate().catch((e) => e);
    expect(err.errors.totalCents).toBeDefined();
  });

  it('toJSON exposes id strings and hides secrets', async () => {
    const customer = await createCustomer();
    const json = JSON.parse(JSON.stringify(customer));
    expect(json.id).toBe(customer.id);
    expect(json._id).toBeUndefined();
    expect(json.__v).toBeUndefined();
    expect(json.passwordHash).toBeUndefined();
  });
});
