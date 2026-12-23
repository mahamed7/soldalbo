const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');

useTestDb();

const app = createApp();
const api = () => request(app);
const protectedRoutes = [
  '/api/v1/me',
  '/api/v1/orders',
  '/api/v1/admin/orders',
  '/api/v1/admin/menu-items',
];

describe('protected routes', () => {
  it.each(protectedRoutes)('GET %s refuses a request without a token', async (route) => {
    const response = await api().get(route);

    expect(response.status).toBe(401);
  });

  it.each(protectedRoutes)('GET %s refuses a request with a wrong token', async (route) => {
    const response = await api()
      .get(route)
      .set('Authorization', 'Bearer not-a-valid-token');

    expect(response.status).toBe(401);
  });
});
