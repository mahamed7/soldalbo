const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { PASSWORD, createRestaurant, createCustomer, createAdmin } = require('../helpers/factories');
const { sent } = require('../../src/services/notify/console.notifier');
const { RefreshToken } = require('../../src/models');

useTestDb();
const app = createApp();
const api = () => request(app);

describe('POST /auth/register', () => {
  it('creates a customer, normalizes the phone and returns tokens', async () => {
    const res = await api().post('/api/v1/auth/register').send({
      name: 'Amina Yusuf',
      phone: '063 4000001',
      email: 'Amina@Example.test',
      password: 'Secret123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const { user, accessToken, refreshToken } = res.body.data;
    expect(user).toMatchObject({
      name: 'Amina Yusuf',
      phone: '+252634000001',
      email: 'amina@example.test',
      role: 'customer',
    });
    expect(user.passwordHash).toBeUndefined();
    expect(typeof user.id).toBe('string');
    expect(accessToken).toBeTruthy();
    expect(refreshToken).toHaveLength(128);
  });

  it('rejects a weak password with field details', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Amina', phone: '0634000001', password: 'password' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].path).toBe('password');
  });

  it('returns 409 for a phone that is already registered', async () => {
    await createCustomer({ phone: '+252634000001' });
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Someone', phone: '+252634000001', password: 'Secret123' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('strips fields such as role', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Sneaky', phone: '0634000009', password: 'Secret123', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('customer');
  });
});

describe('login portals', () => {
  it('lets a customer log in with phone or email on /auth/login', async () => {
    await createCustomer({ phone: '+252634000002', email: 'hodan@example.test' });
    const byPhone = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: '0634000002', password: PASSWORD });
    const byEmail = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: 'HODAN@example.test', password: PASSWORD });
    expect(byPhone.status).toBe(200);
    expect(byEmail.status).toBe(200);
  });

  it('gives the same generic error for a wrong password and an unknown user', async () => {
    await createCustomer({ phone: '+252634000003' });
    const wrong = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: '0634000003', password: 'Nope12345' });
    const unknown = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: '0639999999', password: 'Nope12345' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error).toEqual(unknown.body.error);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('keeps portals separate without revealing the role', async () => {
    const restaurant = await createRestaurant();
    const admin = await createAdmin(restaurant);
    const customer = await createCustomer();

    const adminOnCustomer = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: admin.phone, password: PASSWORD });
    const customerOnAdmin = await api()
      .post('/api/v1/auth/admin/login')
      .send({ identifier: customer.phone, password: PASSWORD });
    expect(adminOnCustomer.status).toBe(401);
    expect(adminOnCustomer.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(customerOnAdmin.status).toBe(401);
    expect(customerOnAdmin.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rewrites an older, slower password hash at the next login', async () => {
    const bcrypt = require('bcryptjs');
    const { User } = require('../../src/models');
    const customer = await createCustomer({ passwordHash: bcrypt.hashSync(PASSWORD, 5) });
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: customer.phone, password: PASSWORD });
    expect(res.status).toBe(200);
    const saved = await User.findById(customer._id).select('+passwordHash');
    expect(bcrypt.getRounds(saved.passwordHash)).toBe(4);
    expect(await bcrypt.compare(PASSWORD, saved.passwordHash)).toBe(true);
  });

  it('returns the restaurant summary on admin login', async () => {
    const restaurant = await createRestaurant({
      name: 'Barwaaqo Kitchen',
      slug: 'barwaaqo-kitchen',
    });
    const admin = await createAdmin(restaurant);
    const res = await api()
      .post('/api/v1/auth/admin/login')
      .send({ identifier: admin.phone, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('admin');
    expect(res.body.data.user.restaurant).toBe(restaurant.id);
    expect(res.body.data.restaurant).toMatchObject({
      id: restaurant.id,
      name: 'Barwaaqo Kitchen',
      isOpenNow: true,
    });
  });

  it('refuses inactive accounts', async () => {
    const customer = await createCustomer({ isActive: false });
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: customer.phone, password: PASSWORD });
    expect(res.status).toBe(401);
  });
});

describe('tokens', () => {
  async function loginCustomer() {
    const customer = await createCustomer();
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: customer.phone, password: PASSWORD });
    return res.body.data;
  }

  it('GET /auth/me needs a valid token', async () => {
    const { accessToken, user } = await loginCustomer();
    const ok = await api().get('/api/v1/auth/me').set('Authorization', `Bearer ${accessToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.id).toBe(user.id);

    const none = await api().get('/api/v1/auth/me');
    expect(none.status).toBe(401);
    expect(none.body.error.code).toBe('UNAUTHENTICATED');

    const bad = await api().get('/api/v1/auth/me').set('Authorization', 'Bearer not-a-token');
    expect(bad.status).toBe(401);
  });

  it('reports an expired access token as TOKEN_EXPIRED', async () => {
    const jwt = require('jsonwebtoken');
    const customer = await createCustomer();
    const expired = jwt.sign(
      { sub: customer.id, role: 'customer', exp: Math.floor(Date.now() / 1000) - 10 },
      process.env.JWT_ACCESS_SECRET,
    );
    const res = await api().get('/api/v1/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('rotates refresh tokens and revokes everything when an old one is reused', async () => {
    const first = await loginCustomer();
    const r1 = await api().post('/api/v1/auth/refresh').send({ refreshToken: first.refreshToken });
    expect(r1.status).toBe(200);
    expect(r1.body.data.refreshToken).not.toBe(first.refreshToken);

    // Reusing the first token is treated as theft: all sessions end.
    const reuse = await api()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: first.refreshToken });
    expect(reuse.status).toBe(401);
    const afterTheft = await api()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: r1.body.data.refreshToken });
    expect(afterTheft.status).toBe(401);
  });

  it('stores only hashes of refresh tokens', async () => {
    const { refreshToken } = await loginCustomer();
    const stored = await RefreshToken.findOne({});
    expect(stored.tokenHash).not.toBe(refreshToken);
    expect(stored.tokenHash).toHaveLength(64);
  });

  it('logout revokes the refresh token', async () => {
    const { accessToken, refreshToken } = await loginCustomer();
    const out = await api()
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ refreshToken });
    expect(out.status).toBe(200);
    const again = await api().post('/api/v1/auth/refresh').send({ refreshToken });
    expect(again.status).toBe(401);
  });
});

describe('password reset', () => {
  it('always answers 200, even for unknown accounts', async () => {
    const res = await api().post('/api/v1/auth/forgot-password').send({ identifier: '0639999998' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { deliveryMode: 'test' } });
  });

  it('resets with the sent code, then revokes old sessions', async () => {
    const customer = await createCustomer();
    const login = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: customer.phone, password: PASSWORD });

    const forgot = await api()
      .post('/api/v1/auth/forgot-password')
      .send({ identifier: customer.phone });
    expect(forgot.body.data).toEqual({ deliveryMode: 'test' });
    const { code } = sent[sent.length - 1].data;
    expect(code).toMatch(/^\d{6}$/);

    const wrongCode = code === '000000' ? '111111' : '000000';
    const bad = await api()
      .post('/api/v1/auth/reset-password')
      .send({ identifier: customer.phone, code: wrongCode, newPassword: 'NewPass123' });
    expect(bad.status).toBe(400);

    const ok = await api()
      .post('/api/v1/auth/reset-password')
      .send({ identifier: customer.phone, code, newPassword: 'NewPass123' });
    expect(ok.status).toBe(200);

    const oldSession = await api()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: login.body.data.refreshToken });
    expect(oldSession.status).toBe(401);
    const newLogin = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: customer.phone, password: 'NewPass123' });
    expect(newLogin.status).toBe(200);

    const reused = await api()
      .post('/api/v1/auth/reset-password')
      .send({ identifier: customer.phone, code, newPassword: 'Another123' });
    expect(reused.status).toBe(400);
  });

  it('locks the code after 5 wrong tries', async () => {
    const customer = await createCustomer();
    await api().post('/api/v1/auth/forgot-password').send({ identifier: customer.phone });
    const { code } = sent[sent.length - 1].data;
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i += 1) {
      await api()
        .post('/api/v1/auth/reset-password')
        .send({ identifier: customer.phone, code: wrong, newPassword: 'NewPass123' });
    }
    const res = await api()
      .post('/api/v1/auth/reset-password')
      .send({ identifier: customer.phone, code, newPassword: 'NewPass123' });
    expect(res.status).toBe(400);
  });
});
