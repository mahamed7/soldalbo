const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { PASSWORD, createRestaurant, createCustomer, createAdmin } = require('../helpers/factories');
const { User } = require('../../src/models');

useTestDb();
const app = createApp();
const api = () => request(app);

const HOME = { label: 'Home', district: 'Sheikh Osman', landmark: 'Near the main market' };

async function addAddress(user, body = HOME) {
  const res = await api().post('/api/v1/me/addresses').set(bearer(user)).send(body);
  expect(res.status).toBe(201);
  return res.body.data;
}

describe('access control on /me', () => {
  it('requires a token (401)', async () => {
    const res = await api().patch('/api/v1/me').send({ name: 'X Y' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
    expect((await api().get('/api/v1/me/addresses')).status).toBe(401);
  });

  it('rejects an admin token with 403', async () => {
    const admin = await createAdmin(await createRestaurant());
    for (const req of [
      api().patch('/api/v1/me').send({ name: 'Admin New' }),
      api()
        .patch('/api/v1/me/password')
        .send({ currentPassword: PASSWORD, newPassword: 'NewPass123' }),
      api().get('/api/v1/me/addresses'),
      api().post('/api/v1/me/addresses').send(HOME),
    ]) {
      const res = await req.set(bearer(admin));
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    }
  });
});

describe('PATCH /me', () => {
  it('updates name, email and phone (normalized) and returns { user }', async () => {
    const user = await createCustomer();
    const res = await api()
      .patch('/api/v1/me')
      .set(bearer(user))
      .send({ name: 'Hodan Ali', email: 'Hodan@Example.test', phone: '063 4999001' });
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({
      id: user.id,
      name: 'Hodan Ali',
      email: 'hodan@example.test',
      phone: '+252634999001',
      role: 'customer',
      addresses: [],
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();
    const saved = await User.findById(user._id).lean();
    expect(saved.phone).toBe('+252634999001');
  });

  it('removes the email when sent as an empty string', async () => {
    const user = await createCustomer({ email: 'old@example.test' });
    const res = await api().patch('/api/v1/me').set(bearer(user)).send({ email: '' });
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBeUndefined();
    expect((await User.findById(user._id).lean()).email).toBeUndefined();
  });

  it('strips fields such as role and isActive', async () => {
    const user = await createCustomer();
    const res = await api()
      .patch('/api/v1/me')
      .set(bearer(user))
      .send({ name: 'Still Customer', role: 'admin', isActive: false, restaurant: user.id });
    expect(res.status).toBe(200);
    const saved = await User.findById(user._id).lean();
    expect(saved).toMatchObject({ name: 'Still Customer', role: 'customer', isActive: true });
    expect(saved.restaurant).toBeUndefined();
  });

  it('returns 409 with details for a phone or email used by someone else', async () => {
    await createCustomer({ phone: '+252634555001', email: 'taken@example.test' });
    const user = await createCustomer({ email: 'mine@example.test' });

    const phone = await api().patch('/api/v1/me').set(bearer(user)).send({ phone: '0634555001' });
    expect(phone.status).toBe(409);
    expect(phone.body.error.code).toBe('CONFLICT');
    expect(phone.body.error.details).toEqual([
      { path: 'phone', message: 'Phone is already registered' },
    ]);

    const email = await api()
      .patch('/api/v1/me')
      .set(bearer(user))
      .send({ email: 'TAKEN@example.test' });
    expect(email.status).toBe(409);
    expect(email.body.error.details).toEqual([
      { path: 'email', message: 'Email is already registered' },
    ]);

    // Keeping your own phone/email is not a conflict.
    const same = await api()
      .patch('/api/v1/me')
      .set(bearer(user))
      .send({ phone: user.phone, email: 'mine@example.test' });
    expect(same.status).toBe(200);
  });

  it('validates input', async () => {
    const user = await createCustomer();
    for (const [body, path] of [
      [{ phone: '12345' }, 'phone'],
      [{ email: 'not-an-email' }, 'email'],
      [{ name: 'A' }, 'name'],
    ]) {
      const res = await api().patch('/api/v1/me').set(bearer(user)).send(body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details[0].path).toBe(path);
    }
  });
});

describe('PATCH /me/password', () => {
  it('changes the password with the current one', async () => {
    const user = await createCustomer();
    const res = await api()
      .patch('/api/v1/me/password')
      .set(bearer(user))
      .send({ currentPassword: PASSWORD, newPassword: 'Brandnew99' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });

    const login = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: user.phone, password: 'Brandnew99' });
    expect(login.status).toBe(200);
  });

  it('rejects a wrong current password and a weak new one', async () => {
    const user = await createCustomer();
    const wrong = await api()
      .patch('/api/v1/me/password')
      .set(bearer(user))
      .send({ currentPassword: 'Wrong1234', newPassword: 'Brandnew99' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.details[0].path).toBe('currentPassword');

    const weak = await api()
      .patch('/api/v1/me/password')
      .set(bearer(user))
      .send({ currentPassword: PASSWORD, newPassword: 'short' });
    expect(weak.status).toBe(400);
    expect(weak.body.error.details[0].path).toBe('newPassword');
  });
});

describe('/me/addresses', () => {
  it('creates an address (201), defaults city to Borama and makes the first one default', async () => {
    const user = await createCustomer();
    const res = await api()
      .post('/api/v1/me/addresses')
      .set(bearer(user))
      .send({ ...HOME, street: 'Road 1', notes: 'Blue gate', isDefault: false, extra: 'x' });
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.any(String),
      label: 'Home',
      city: 'Borama',
      district: 'Sheikh Osman',
      street: 'Road 1',
      landmark: 'Near the main market',
      notes: 'Blue gate',
      isDefault: true,
    });

    const list = await api().get('/api/v1/me/addresses').set(bearer(user));
    expect(list.status).toBe(200);
    expect(list.body.data).toEqual([res.body.data]);
  });

  it('validates required fields', async () => {
    const user = await createCustomer();
    const res = await api()
      .post('/api/v1/me/addresses')
      .set(bearer(user))
      .send({ label: 'Home', district: 'Qoorgaab' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.path)).toContain('landmark');

    const long = await api()
      .post('/api/v1/me/addresses')
      .set(bearer(user))
      .send({ ...HOME, label: 'x'.repeat(31) });
    expect(long.status).toBe(400);
  });

  it('keeps exactly one default: new default clears the others', async () => {
    const user = await createCustomer();
    const first = await addAddress(user);
    const second = await addAddress(user, { ...HOME, label: 'Office' });
    expect(second.isDefault).toBe(false);
    const third = await addAddress(user, { ...HOME, label: 'Mum', isDefault: true });
    expect(third.isDefault).toBe(true);

    const list = await api().get('/api/v1/me/addresses').set(bearer(user));
    const defaults = list.body.data.filter((a) => a.isDefault).map((a) => a.id);
    expect(defaults).toEqual([third.id]);

    const patched = await api()
      .patch(`/api/v1/me/addresses/${first.id}`)
      .set(bearer(user))
      .send({ isDefault: true });
    expect(patched.status).toBe(200);
    expect(patched.body.data.isDefault).toBe(true);
    const after = await api().get('/api/v1/me/addresses').set(bearer(user));
    expect(after.body.data.filter((a) => a.isDefault).map((a) => a.id)).toEqual([first.id]);
  });

  it('PATCH updates fields, clears optional ones and unsetting the default moves it', async () => {
    const user = await createCustomer();
    const a = await addAddress(user, { ...HOME, street: 'Road 1' });
    const b = await addAddress(user, { ...HOME, label: 'Office' });

    const res = await api()
      .patch(`/api/v1/me/addresses/${a.id}`)
      .set(bearer(user))
      .send({ landmark: 'Opposite the bank', street: '', isDefault: false });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: a.id,
      landmark: 'Opposite the bank',
      isDefault: false,
    });
    expect(res.body.data.street).toBeUndefined();

    const list = await api().get('/api/v1/me/addresses').set(bearer(user));
    expect(list.body.data.filter((x) => x.isDefault).map((x) => x.id)).toEqual([b.id]);
  });

  it('the only address stays the default', async () => {
    const user = await createCustomer();
    const a = await addAddress(user);
    const res = await api()
      .patch(`/api/v1/me/addresses/${a.id}`)
      .set(bearer(user))
      .send({ isDefault: false });
    expect(res.body.data.isDefault).toBe(true);
  });

  it('deleting the default promotes another address', async () => {
    const user = await createCustomer();
    const a = await addAddress(user);
    const b = await addAddress(user, { ...HOME, label: 'Office' });

    const del = await api().delete(`/api/v1/me/addresses/${a.id}`).set(bearer(user));
    expect(del.status).toBe(200);
    expect(del.body).toEqual({ success: true, data: {} });

    const list = await api().get('/api/v1/me/addresses').set(bearer(user));
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({ id: b.id, isDefault: true });

    await api().delete(`/api/v1/me/addresses/${b.id}`).set(bearer(user)).expect(200);
    const empty = await api().get('/api/v1/me/addresses').set(bearer(user));
    expect(empty.body.data).toEqual([]);
  });

  it('allows at most 10 addresses', async () => {
    const user = await createCustomer();
    for (let i = 0; i < 10; i += 1) await addAddress(user, { ...HOME, label: `Place ${i}` });
    const res = await api().post('/api/v1/me/addresses').set(bearer(user)).send(HOME);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].path).toBe('addresses');
    expect((await User.findById(user._id).lean()).addresses).toHaveLength(10);
  });

  it("returns 404 for another customer's address, unknown and malformed ids", async () => {
    const owner = await createCustomer();
    const other = await createCustomer();
    const address = await addAddress(owner);

    for (const id of [address.id, new mongoose.Types.ObjectId().toString(), 'bad-id']) {
      const patch = await api()
        .patch(`/api/v1/me/addresses/${id}`)
        .set(bearer(other))
        .send({ label: 'Stolen' });
      expect(patch.status).toBe(404);
      expect(patch.body.error.code).toBe('NOT_FOUND');
      const del = await api().delete(`/api/v1/me/addresses/${id}`).set(bearer(other));
      expect(del.status).toBe(404);
    }

    const saved = await User.findById(owner._id).lean();
    expect(saved.addresses).toHaveLength(1);
    expect(saved.addresses[0].label).toBe('Home');
  });
});

describe('PATCH /me/password: other devices', () => {
  const login = async (user) =>
    (await api().post('/api/v1/auth/login').send({ identifier: user.phone, password: PASSWORD }))
      .body.data;
  const refresh = (refreshToken) => api().post('/api/v1/auth/refresh').send({ refreshToken });
  const me = (accessToken) =>
    api().get('/api/v1/auth/me').set('Authorization', `Bearer ${accessToken}`);

  it('signs out every other device and keeps this one logged in', async () => {
    const user = await createCustomer();
    const stolenPhone = await login(user);
    const thisPhone = await login(user);
    // Tokens carry whole seconds; a change in a later second must end older ones.
    await new Promise((r) => setTimeout(r, 1100));

    const res = await api()
      .patch('/api/v1/me/password')
      .set('Authorization', `Bearer ${thisPhone.accessToken}`)
      .send({ currentPassword: PASSWORD, newPassword: 'NewPass123' });
    expect(res.status).toBe(200);
    const fresh = res.body.data;
    expect(fresh).toEqual({ accessToken: expect.any(String), refreshToken: expect.any(String) });

    // The other device loses both its login token and its renewal token at once.
    expect((await me(stolenPhone.accessToken)).status).toBe(401);
    expect((await refresh(stolenPhone.refreshToken)).status).toBe(401);
    // Its old renewal token turning up is not mistaken for theft: this device keeps working.
    expect((await me(fresh.accessToken)).status).toBe(200);
    const renewed = await refresh(fresh.refreshToken);
    expect(renewed.status).toBe(200);
    expect((await me(renewed.body.data.accessToken)).status).toBe(200);
  });

  it('leaves every session alone when the current password is wrong', async () => {
    const user = await createCustomer();
    const other = await login(user);
    const res = await api()
      .patch('/api/v1/me/password')
      .set(bearer(user))
      .send({ currentPassword: 'Wrong1234', newPassword: 'NewPass123' });
    expect(res.status).toBe(400);
    expect((await refresh(other.refreshToken)).status).toBe(200);
  });
});
