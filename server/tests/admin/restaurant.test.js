const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { createRestaurant, createAdmin, createCustomer } = require('../helpers/factories');
const { Restaurant } = require('../../src/models');

useTestDb();
const app = createApp();
const api = () => request(app);
const URL = '/api/v1/admin/restaurant';

async function setup() {
  const restaurant = await createRestaurant();
  const admin = await createAdmin(restaurant);
  const other = await createRestaurant();
  return { restaurant, auth: bearer(admin), other };
}

const week = (open = '08:00', close = '22:00') =>
  [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open, close }));

describe('GET /admin/restaurant', () => {
  it("returns the admin's own restaurant with all settings", async () => {
    const { restaurant, auth } = await setup();
    const res = await api().get(URL).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: restaurant.id,
      name: restaurant.name,
      isAcceptingOrders: true,
      pickupEnabled: true,
      deliveryEnabled: true,
      minOrderCents: 0,
      paymentMethods: {
        zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-1' },
        edahab: { enabled: false },
        cash: { enabled: true },
      },
    });
    expect(res.body.data.openingHours).toHaveLength(7);
    expect(res.body.data.menuCategories).toHaveLength(1);
  });

  it('is admin-only', async () => {
    expect((await api().get(URL)).status).toBe(401);
    const customer = await createCustomer();
    expect((await api().get(URL).set(bearer(customer))).status).toBe(403);
  });
});

describe('PATCH /admin/restaurant', () => {
  it('updates profile fields and keeps unknown fields out', async () => {
    const { restaurant, auth, other } = await setup();
    const res = await api()
      .patch(URL)
      .set(auth)
      .send({
        name: 'Hiddo Kitchen',
        description: 'Fresh Somali food',
        cuisines: ['somali', 'grill', 'somali'],
        phone: '063 4555555',
        email: 'Hello@Hiddo.test',
        address: { district: 'Qoorgaab', landmark: 'Near the market' },
        logoUrl: '/uploads/logo.png',
        isFeatured: true,
        slug: other.slug,
        rating: { average: 5, count: 999 },
      });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      name: 'Hiddo Kitchen',
      description: 'Fresh Somali food',
      cuisines: ['somali', 'grill'],
      phone: '+252634555555',
      email: 'hello@hiddo.test',
      logoUrl: '/uploads/logo.png',
      address: { city: 'Borama', district: 'Qoorgaab', landmark: 'Near the market' },
      isFeatured: false,
      slug: restaurant.slug,
      rating: { average: 0, count: 0 },
    });

    const cleared = await api().patch(URL).set(auth).send({ email: '' });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.email).toBeUndefined();
  });

  it('saves opening hours, including closing after midnight and closed days', async () => {
    const { auth } = await setup();
    const hours = week('10:00', '02:00');
    hours[5] = { day: 5, closed: true };
    const res = await api()
      .patch(URL)
      .set(auth)
      .send({ openingHours: [...hours].reverse() });
    expect(res.status).toBe(200);
    expect(res.body.data.openingHours.map((h) => h.day)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(res.body.data.openingHours[0]).toEqual({
      day: 0,
      open: '10:00',
      close: '02:00',
      closed: false,
    });
    expect(res.body.data.openingHours[5].closed).toBe(true);
  });

  it('rejects bad opening hours', async () => {
    const { auth } = await setup();
    const bad = [
      week().slice(0, 6), // 6 entries
      [...week().slice(0, 6), { day: 0, open: '08:00', close: '22:00' }], // duplicate day
      week('8:00', '22:00'), // not HH:mm
      week('08:00', '24:00'),
      [...week().slice(0, 6), { day: 7, open: '08:00', close: '22:00' }],
      [...week().slice(0, 6), { day: 6 }], // open day without times
    ];
    for (const openingHours of bad) {
      const res = await api().patch(URL).set(auth).send({ openingHours });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('validates other fields', async () => {
    const { auth } = await setup();
    for (const body of [
      { name: 'X' },
      { cuisines: [] },
      { cuisines: ['pizza'] },
      { cuisines: ['somali', 'grill', 'cafe', 'breakfast'] },
      { phone: '12345' },
      { email: 'not-an-email' },
      { coverImageUrl: 'javascript:alert(1)' },
    ]) {
      const res = await api().patch(URL).set(auth).send(body);
      expect(res.status).toBe(400);
    }
  });
});

describe('PATCH /admin/restaurant/availability', () => {
  it('toggles accepting orders', async () => {
    const { restaurant, auth } = await setup();
    const off = await api()
      .patch(`${URL}/availability`)
      .set(auth)
      .send({ isAcceptingOrders: false });
    expect(off.status).toBe(200);
    expect(off.body.data).toMatchObject({ isAcceptingOrders: false, isOpenNow: false });
    expect((await Restaurant.findById(restaurant._id)).isAcceptingOrders).toBe(false);

    const bad = await api()
      .patch(`${URL}/availability`)
      .set(auth)
      .send({ isAcceptingOrders: 'no' });
    expect(bad.status).toBe(400);
  });
});

describe('PATCH /admin/restaurant/fulfillment', () => {
  it('updates fulfillment settings', async () => {
    const { auth } = await setup();
    const res = await api().patch(`${URL}/fulfillment`).set(auth).send({
      deliveryEnabled: false,
      deliveryFeeCents: 150,
      minOrderCents: 500,
      avgPrepMinutes: 30,
      deliveryAreaNote: 'Inside Borama',
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      pickupEnabled: true,
      deliveryEnabled: false,
      deliveryFeeCents: 150,
      minOrderCents: 500,
      avgPrepMinutes: 30,
      deliveryAreaNote: 'Inside Borama',
    });
  });

  it('keeps at least one of pickup or delivery enabled', async () => {
    const { restaurant, auth } = await setup();
    await api().patch(`${URL}/fulfillment`).set(auth).send({ deliveryEnabled: false });
    const res = await api().patch(`${URL}/fulfillment`).set(auth).send({ pickupEnabled: false });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.path)).toContain('fulfillment');
    expect((await Restaurant.findById(restaurant._id)).fulfillment.pickupEnabled).toBe(true);
  });

  it('validates cents and prep minutes', async () => {
    const { auth } = await setup();
    for (const body of [
      { deliveryFeeCents: -1 },
      { deliveryFeeCents: 1.5 },
      { minOrderCents: -100 },
      { avgPrepMinutes: 4 },
      { avgPrepMinutes: 121 },
    ]) {
      const res = await api().patch(`${URL}/fulfillment`).set(auth).send(body);
      expect(res.status).toBe(400);
    }
  });
});

describe('PATCH /admin/restaurant/payment-methods', () => {
  it('enables eDahab with a merchant number and disables cash', async () => {
    const { auth } = await setup();
    const res = await api()
      .patch(`${URL}/payment-methods`)
      .set(auth)
      .send({
        edahab: { enabled: true, merchantNumber: '  DEMO-EDAHAB-9 ' },
        cash: { enabled: false },
      });
    expect(res.status).toBe(200);
    expect(res.body.data.paymentMethods).toEqual({
      zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-1' },
      edahab: { enabled: true, merchantNumber: 'DEMO-EDAHAB-9' },
      cash: { enabled: false },
    });
  });

  it('requires a merchant number for an enabled wallet', async () => {
    const { auth } = await setup();
    const res = await api()
      .patch(`${URL}/payment-methods`)
      .set(auth)
      .send({ edahab: { enabled: true } });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.path)).toContain(
      'paymentMethods.edahab.merchantNumber',
    );

    const blank = await api()
      .patch(`${URL}/payment-methods`)
      .set(auth)
      .send({ zaad: { enabled: true, merchantNumber: '   ' } });
    expect(blank.status).toBe(400);

    const long = await api()
      .patch(`${URL}/payment-methods`)
      .set(auth)
      .send({ zaad: { enabled: true, merchantNumber: '1'.repeat(21) } });
    expect(long.status).toBe(400);
  });

  it('keeps at least one payment method enabled', async () => {
    const { restaurant, auth } = await setup();
    const res = await api()
      .patch(`${URL}/payment-methods`)
      .set(auth)
      .send({ zaad: { enabled: false }, cash: { enabled: false } });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.path)).toContain('paymentMethods');
    const fresh = await Restaurant.findById(restaurant._id);
    expect(fresh.paymentMethods.cash.enabled).toBe(true);
  });
});

describe('tenant isolation', () => {
  it("only ever changes the admin's own restaurant", async () => {
    const { auth, other } = await setup();
    await api().patch(URL).set(auth).send({ name: 'Changed Name' });
    await api().patch(`${URL}/availability`).set(auth).send({ isAcceptingOrders: false });
    const fresh = await Restaurant.findById(other._id);
    expect(fresh.name).toBe(other.name);
    expect(fresh.isAcceptingOrders).toBe(true);
  });
});
