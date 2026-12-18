const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { PASSWORD, createRestaurant, createAdmin, createCustomer } = require('../helpers/factories');
const { User } = require('../../src/models');

useTestDb();
const app = createApp();
const api = () => request(app);
const URL = '/api/v1/admin/profile';

async function setup() {
  const restaurant = await createRestaurant();
  const admin = await createAdmin(restaurant, { email: 'admin@kitchen.test' });
  return { restaurant, admin, auth: bearer(admin) };
}

describe('GET /admin/profile', () => {
  it('returns the admin and a restaurant summary, never the password hash', async () => {
    const { restaurant, admin, auth } = await setup();
    const res = await api().get(URL).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({
      id: admin.id,
      name: admin.name,
      phone: admin.phone,
      email: 'admin@kitchen.test',
      role: 'admin',
      restaurant: restaurant.id,
    });
    expect(res.body.data.restaurant).toMatchObject({ id: restaurant.id, name: restaurant.name });
    expect(res.body.data.restaurant.paymentMethods).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  it('is admin-only', async () => {
    expect((await api().get(URL)).status).toBe(401);
    const customer = await createCustomer();
    expect((await api().get(URL).set(bearer(customer))).status).toBe(403);
  });
});

describe('PATCH /admin/profile', () => {
  it('updates name, phone and email', async () => {
    const { auth } = await setup();
    const res = await api().patch(URL).set(auth).send({
      name: ' Hodan Ali ',
      phone: '063 7123456',
      email: 'Hodan@Kitchen.test',
      role: 'customer',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({
      name: 'Hodan Ali',
      phone: '+252637123456',
      email: 'hodan@kitchen.test',
      role: 'admin',
    });
    expect(Object.keys(res.body.data)).toEqual(['user']);
  });

  it('clears the email with an empty string', async () => {
    const { admin, auth } = await setup();
    const res = await api().patch(URL).set(auth).send({ email: '' });
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBeUndefined();
    expect((await User.findById(admin._id)).email).toBeUndefined();
  });

  it('returns 409 for a phone or email used by another account', async () => {
    const { auth } = await setup();
    const customer = await createCustomer({ email: 'taken@example.test' });

    const phone = await api().patch(URL).set(auth).send({ phone: customer.phone });
    expect(phone.status).toBe(409);
    expect(phone.body.error.details).toEqual([{ path: 'phone', message: 'Already in use' }]);

    const email = await api().patch(URL).set(auth).send({ email: 'TAKEN@example.test' });
    expect(email.status).toBe(409);
    expect(email.body.error.details).toEqual([{ path: 'email', message: 'Already in use' }]);
  });

  it('accepts its own current phone and email', async () => {
    const { admin, auth } = await setup();
    const res = await api()
      .patch(URL)
      .set(auth)
      .send({ phone: admin.phone, email: 'admin@kitchen.test' });
    expect(res.status).toBe(200);
  });

  it('validates input', async () => {
    const { auth } = await setup();
    for (const body of [{ name: 'A' }, { phone: 'abc' }, { email: 'nope' }]) {
      expect((await api().patch(URL).set(auth).send(body)).status).toBe(400);
    }
  });
});

describe('PATCH /admin/profile/password', () => {
  it('changes the password with the current one', async () => {
    const { admin, auth } = await setup();
    const res = await api()
      .patch(`${URL}/password`)
      .set(auth)
      .send({ currentPassword: PASSWORD, newPassword: 'NewSecret99' });
    expect(res.status).toBe(200);
    // New tokens for this device.
    expect(res.body.data).toEqual({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });

    const login = await api()
      .post('/api/v1/auth/admin/login')
      .send({ identifier: admin.phone, password: 'NewSecret99' });
    expect(login.status).toBe(200);
  });

  it('rejects a wrong current password and a weak new one (400)', async () => {
    const { auth } = await setup();
    const wrong = await api()
      .patch(`${URL}/password`)
      .set(auth)
      .send({ currentPassword: 'Wrong1234', newPassword: 'NewSecret99' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.details[0].path).toBe('currentPassword');

    const weak = await api()
      .patch(`${URL}/password`)
      .set(auth)
      .send({ currentPassword: PASSWORD, newPassword: 'short' });
    expect(weak.status).toBe(400);
  });
});
