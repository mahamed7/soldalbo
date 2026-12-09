const fs = require('fs');
const path = require('path');
const storage = require('../../src/services/storage/local.storage');

const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');

describe('local storage', () => {
  it('saves real images under a random name and deletes them again', async () => {
    const { url } = await storage.saveImage({ buffer: PNG, mimetype: 'image/png' });
    expect(url).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/);
    const file = path.resolve(process.env.UPLOAD_DIR, path.basename(url));
    expect(fs.existsSync(file)).toBe(true);
    await storage.remove(url);
    expect(fs.existsSync(file)).toBe(false);
  });

  it('judges the type by content, not by the claimed type', async () => {
    const fake = Buffer.from('<?php echo "not an image"; ?>  padding');
    await expect(storage.saveImage({ buffer: fake, mimetype: 'image/png' })).rejects.toMatchObject({
      status: 400,
    });
  });

  it('never removes paths it did not create', async () => {
    const outside = path.resolve('package.json');
    await storage.remove('/uploads/../package.json');
    await storage.remove('../../package.json');
    expect(fs.existsSync(outside)).toBe(true);
  });
});
