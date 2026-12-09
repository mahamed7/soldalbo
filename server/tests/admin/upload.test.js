const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { createApp } = require('../../src/app');
const env = require('../../src/config/env');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const { createRestaurant, createAdmin, createCustomer } = require('../helpers/factories');
const { getStorage } = require('../../src/services/storage/StorageService');

useTestDb();
const app = createApp();
const api = () => request(app);
const URL = '/api/v1/admin/uploads';

// A real 1×1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

const savedUrls = [];
afterAll(async () => {
  await Promise.all(savedUrls.map((u) => getStorage().remove(u)));
});

async function adminAuth() {
  const restaurant = await createRestaurant();
  return bearer(await createAdmin(restaurant));
}

describe('POST /admin/uploads', () => {
  it('stores a real PNG under a random name and returns its url (201)', async () => {
    const auth = await adminAuth();
    const res = await api()
      .post(URL)
      .set(auth)
      .attach('image', PNG, { filename: '../../evil name.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.data.url).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/);
    savedUrls.push(res.body.data.url);

    const file = path.resolve(env.UPLOAD_DIR, path.basename(res.body.data.url));
    expect(fs.readFileSync(file).equals(PNG)).toBe(true);

    const served = await api().get(res.body.data.url);
    expect(served.status).toBe(200);
  });

  it('rejects a text file named .png (magic bytes)', async () => {
    const auth = await adminAuth();
    const res = await api()
      .post(URL)
      .set(auth)
      .attach('image', Buffer.from('this is definitely not an image file'), {
        filename: 'photo.png',
        contentType: 'image/png',
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a non-image type', async () => {
    const auth = await adminAuth();
    const res = await api()
      .post(URL)
      .set(auth)
      .attach('image', Buffer.from('hello'), { filename: 'notes.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });

  it('rejects a file over 3 MB', async () => {
    const auth = await adminAuth();
    const big = Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024)]);
    const res = await api()
      .post(URL)
      .set(auth)
      .attach('image', big, { filename: 'big.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/3 MB/);
  });

  it('requires a file (400)', async () => {
    const auth = await adminAuth();
    const res = await api().post(URL).set(auth).field('other', 'x');
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('image');

    const json = await api().post(URL).set(auth).send({ image: 'data' });
    expect(json.status).toBe(400);
  });

  it('is admin-only', async () => {
    expect((await api().post(URL).attach('image', PNG, 'a.png')).status).toBe(401);
    const customer = await createCustomer();
    const res = await api().post(URL).set(bearer(customer)).attach('image', PNG, 'a.png');
    expect(res.status).toBe(403);
  });
});
