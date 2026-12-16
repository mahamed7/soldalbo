const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../../src/app');
const { createRateLimits } = require('../../src/middleware/rateLimits');
const { connectDb } = require('../../src/config/db');
const mongoose = require('mongoose');
const { useTestDb } = require('../helpers/db');

useTestDb();

function limitedApp() {
  const limits = createRateLimits({ skip: () => false });
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());
  app.post('/login', limits.loginLimiter, (req, res) =>
    res.status(req.body.password === 'right' ? 200 : 401).json({}),
  );
  app.post('/refresh', limits.refreshLimiter, (_req, res) => res.json({}));
  app.get('/any', limits.globalLimiter, (_req, res) => res.json({}));
  return app;
}

async function times(n, send) {
  let last;
  for (let i = 0; i < n; i += 1) last = await send(i);
  return last;
}

describe('rate limits', () => {
  const login = (app, identifier, password) =>
    request(app).post('/login').send({ identifier, password });

  it('blocks password guessing without blocking other people on the same network', async () => {
    const app = limitedApp();
    await times(10, () => login(app, 'a@example.test', 'wrong'));
    expect((await login(app, 'A@example.test ', 'right')).status).toBe(429);
    expect((await login(app, 'b@example.test', 'right')).status).toBe(200);
  });

  it('does not count successful logins', async () => {
    const app = limitedApp();
    const last = await times(15, () => login(app, 'a@example.test', 'right'));
    expect(last.status).toBe(200);
  });

  it('counts session renewals per session', async () => {
    const app = limitedApp();
    const refresh = (refreshToken) => request(app).post('/refresh').send({ refreshToken });
    expect((await times(31, () => refresh('one'))).status).toBe(429);
    expect((await refresh('two')).status).toBe(200);
  });

  it('counts signed-in people by account, and forged tokens by address', async () => {
    const app = limitedApp();
    const remaining = async (token) => {
      const res = await request(app).get('/any').set('Authorization', `Bearer ${token}`);
      return Number(/remaining=(\d+)/.exec(res.headers.ratelimit)[1]);
    };
    const sign = (sub, secret) => jwt.sign({ sub }, secret);
    const good = process.env.JWT_ACCESS_SECRET;
    expect(await remaining(sign('u1', good))).toBe(599);
    expect(await remaining(sign('u2', good))).toBe(599);
    expect(await remaining(sign('x1', 'forged'))).toBe(599);
    expect(await remaining(sign('x2', 'forged'))).toBe(598);
  });
});

describe('database not reachable', () => {
  it('answers 503 at once and recovers', async () => {
    const app = createApp();
    const { host, port, name } = mongoose.connection;
    await mongoose.disconnect();
    const res = await request(app).get('/api/v1/restaurants');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect((await request(app).get('/api/v1/health')).status).toBe(503);

    await connectDb(`mongodb://${host}:${port}/${name}`);
    expect((await request(app).get('/api/v1/restaurants')).status).toBe(200);
  });
});
