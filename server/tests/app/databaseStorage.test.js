const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const storage = require('../../src/services/storage/database.storage');

useTestDb();
const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');

describe('database storage', () => {
  it('saves a photo, serves the same bytes, and deletes it', async () => {
    const app = createApp();
    const { url } = await storage.saveImage({ buffer: PNG });
    expect(url).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/);

    const res = await request(app).get(url);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.body.equals(PNG)).toBe(true);

    await storage.remove(url);
    expect((await request(app).get(url)).status).toBe(404);
  });

  it('refuses files that are not images', async () => {
    await expect(
      storage.saveImage({ buffer: Buffer.from('not an image at all') }),
    ).rejects.toMatchObject({ status: 400 });
  });
});
