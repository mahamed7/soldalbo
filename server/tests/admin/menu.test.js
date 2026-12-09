const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { bearer } = require('../helpers/auth');
const {
  createRestaurant,
  createMenuItem,
  createAdmin,
  createCustomer,
} = require('../helpers/factories');
const { MenuItem, Restaurant } = require('../../src/models');

useTestDb();
const app = createApp();
const api = () => request(app);
const BASE = '/api/v1/admin';

async function setup() {
  const restaurant = await createRestaurant();
  const admin = await createAdmin(restaurant);
  const other = await createRestaurant();
  const otherAdmin = await createAdmin(other);
  return {
    restaurant,
    admin,
    auth: bearer(admin),
    categoryId: restaurant.menuCategories[0]._id.toString(),
    other,
    otherAdmin,
  };
}

describe('admin access', () => {
  it('needs a token (401) and the admin role (403)', async () => {
    const anon = await api().get(`${BASE}/menu-items`);
    expect(anon.status).toBe(401);

    const customer = await createCustomer();
    const res = await api().get(`${BASE}/menu-items`).set(bearer(customer));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');

    const cats = await api().get(`${BASE}/menu-categories`).set(bearer(customer));
    expect(cats.status).toBe(403);
  });
});

describe('menu items', () => {
  it('creates an item (201) in one of the restaurant categories', async () => {
    const { auth, categoryId, restaurant } = await setup();
    const res = await api().post(`${BASE}/menu-items`).set(auth).send({
      name: '  Bariis iyo Hilib  ',
      description: 'Rice with goat meat',
      priceCents: 650,
      compareAtPriceCents: 800,
      categoryId,
      imageUrl: '/uploads/abc.png',
      isDeleted: true, // unknown/protected fields are stripped
      restaurant: new mongoose.Types.ObjectId().toString(),
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      restaurant: restaurant.id,
      categoryId,
      name: 'Bariis iyo Hilib',
      description: 'Rice with goat meat',
      priceCents: 650,
      compareAtPriceCents: 800,
      imageUrl: '/uploads/abc.png',
      isAvailable: true,
    });
    const stored = await MenuItem.findById(res.body.data.id);
    expect(stored.isDeleted).toBe(false);
    expect(stored.restaurant.toString()).toBe(restaurant.id);
  });

  it('rejects a category that is not in this restaurant (400 on categoryId)', async () => {
    const { auth, other } = await setup();
    const res = await api()
      .post(`${BASE}/menu-items`)
      .set(auth)
      .send({ name: 'Shaah', priceCents: 50, categoryId: other.menuCategories[0]._id.toString() });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([expect.objectContaining({ path: 'categoryId' })]);
  });

  it('validates price rules', async () => {
    const { auth, categoryId } = await setup();
    const cases = [
      [{ priceCents: 5 }, 'priceCents'],
      [{ priceCents: 100001 }, 'priceCents'],
      [{ priceCents: 12.5 }, 'priceCents'],
      [{ priceCents: '500' }, 'priceCents'],
      [{ priceCents: 500, compareAtPriceCents: 500 }, 'compareAtPriceCents'],
      [{ priceCents: 500, compareAtPriceCents: 400 }, 'compareAtPriceCents'],
    ];
    for (const [body, path] of cases) {
      const res = await api()
        .post(`${BASE}/menu-items`)
        .set(auth)
        .send({ name: 'Sambuusa', categoryId, ...body });
      expect(res.status).toBe(400);
      expect(res.body.error.details.map((d) => d.path)).toContain(path);
    }

    const noName = await api()
      .post(`${BASE}/menu-items`)
      .set(auth)
      .send({ priceCents: 100, categoryId });
    expect(noName.status).toBe(400);

    const badImage = await api()
      .post(`${BASE}/menu-items`)
      .set(auth)
      .send({ name: 'Sambuusa', priceCents: 100, categoryId, imageUrl: 'javascript:alert(1)' });
    expect(badImage.status).toBe(400);
  });

  it('lists non-deleted items with categoryId, search and availability filters', async () => {
    const { restaurant, auth, categoryId } = await setup();
    await Restaurant.updateOne(
      { _id: restaurant._id },
      { $push: { menuCategories: { name: 'Drinks', sortOrder: 1 } } },
    );
    const fresh = await Restaurant.findById(restaurant._id);
    const drinksId = fresh.menuCategories[1]._id;

    await createMenuItem(restaurant, { name: 'Chicken Suqaar' });
    await createMenuItem(restaurant, { name: 'Beef Suqaar', isAvailable: false });
    await createMenuItem(restaurant, { name: 'Mango Juice', categoryId: drinksId });
    await createMenuItem(restaurant, { name: 'Old Suqaar', isDeleted: true });
    const { other } = await setup();
    await createMenuItem(other, { name: 'Their Suqaar' });

    const all = await api().get(`${BASE}/menu-items`).set(auth);
    expect(all.status).toBe(200);
    expect(all.body.data.map((i) => i.name).sort()).toEqual([
      'Beef Suqaar',
      'Chicken Suqaar',
      'Mango Juice',
    ]);

    const search = await api().get(`${BASE}/menu-items?search=suqaar`).set(auth);
    expect(search.body.data.map((i) => i.name).sort()).toEqual(['Beef Suqaar', 'Chicken Suqaar']);

    const regex = await api()
      .get(`${BASE}/menu-items?search=${encodeURIComponent('.*')}`)
      .set(auth);
    expect(regex.status).toBe(200);
    expect(regex.body.data).toEqual([]);

    const unavailable = await api().get(`${BASE}/menu-items?availability=unavailable`).set(auth);
    expect(unavailable.body.data.map((i) => i.name)).toEqual(['Beef Suqaar']);

    const available = await api().get(`${BASE}/menu-items?availability=available`).set(auth);
    expect(available.body.data).toHaveLength(2);

    const byCat = await api().get(`${BASE}/menu-items?categoryId=${drinksId}`).set(auth);
    expect(byCat.body.data.map((i) => i.name)).toEqual(['Mango Juice']);

    const mains = await api().get(`${BASE}/menu-items?categoryId=${categoryId}&search=`).set(auth);
    expect(mains.body.data).toHaveLength(2);

    const bad = await api().get(`${BASE}/menu-items?availability=sometimes`).set(auth);
    expect(bad.status).toBe(400);
  });

  it('gets, updates and toggles availability', async () => {
    const { restaurant, auth } = await setup();
    const item = await createMenuItem(restaurant, { name: 'Canjeero', priceCents: 200 });

    const got = await api().get(`${BASE}/menu-items/${item.id}`).set(auth);
    expect(got.status).toBe(200);
    expect(got.body.data).toMatchObject({ id: item.id, name: 'Canjeero', priceCents: 200 });

    const patched = await api()
      .patch(`${BASE}/menu-items/${item.id}`)
      .set(auth)
      .send({ name: 'Canjeero with honey', compareAtPriceCents: 300 });
    expect(patched.status).toBe(200);
    expect(patched.body.data).toMatchObject({
      name: 'Canjeero with honey',
      priceCents: 200,
      compareAtPriceCents: 300,
    });

    // Raising the price above the original price is caught on the merged values.
    const tooHigh = await api()
      .patch(`${BASE}/menu-items/${item.id}`)
      .set(auth)
      .send({ priceCents: 300 });
    expect(tooHigh.status).toBe(400);
    expect(tooHigh.body.error.details.map((d) => d.path)).toContain('compareAtPriceCents');

    const cleared = await api()
      .patch(`${BASE}/menu-items/${item.id}`)
      .set(auth)
      .send({ compareAtPriceCents: null, priceCents: 350 });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.compareAtPriceCents).toBeUndefined();
    expect(cleared.body.data.priceCents).toBe(350);

    const off = await api()
      .patch(`${BASE}/menu-items/${item.id}/availability`)
      .set(auth)
      .send({ isAvailable: false });
    expect(off.status).toBe(200);
    expect(off.body.data.isAvailable).toBe(false);

    const missing = await api()
      .patch(`${BASE}/menu-items/${item.id}/availability`)
      .set(auth)
      .send({});
    expect(missing.status).toBe(400);
  });

  it('moves an item only to one of its own categories', async () => {
    const { restaurant, auth, other } = await setup();
    const item = await createMenuItem(restaurant);
    const res = await api()
      .patch(`${BASE}/menu-items/${item.id}`)
      .set(auth)
      .send({ categoryId: other.menuCategories[0]._id.toString() });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('categoryId');
  });

  it('soft-deletes: the item is kept but returns 404 and leaves the list', async () => {
    const { restaurant, auth } = await setup();
    const item = await createMenuItem(restaurant);

    const del = await api().delete(`${BASE}/menu-items/${item.id}`).set(auth);
    expect(del.status).toBe(200);
    expect(del.body).toEqual({ success: true, data: {} });

    const stored = await MenuItem.findById(item.id);
    expect(stored.isDeleted).toBe(true);

    expect((await api().get(`${BASE}/menu-items/${item.id}`).set(auth)).status).toBe(404);
    expect(
      (await api().patch(`${BASE}/menu-items/${item.id}`).set(auth).send({ name: 'Back' })).status,
    ).toBe(404);
    expect((await api().delete(`${BASE}/menu-items/${item.id}`).set(auth)).status).toBe(404);
    const list = await api().get(`${BASE}/menu-items`).set(auth);
    expect(list.body.data).toEqual([]);
  });

  it('returns 404 for malformed and unknown ids', async () => {
    const { auth } = await setup();
    for (const id of ['not-an-id', '123', new mongoose.Types.ObjectId().toString()]) {
      expect((await api().get(`${BASE}/menu-items/${id}`).set(auth)).status).toBe(404);
      expect((await api().delete(`${BASE}/menu-items/${id}`).set(auth)).status).toBe(404);
    }
  });

  it("tenant isolation: another restaurant's item is 404 for read, edit, toggle and delete", async () => {
    const { auth, other } = await setup();
    const theirs = await createMenuItem(other, { name: 'Their Item', priceCents: 900 });
    const url = `${BASE}/menu-items/${theirs.id}`;

    const get = await api().get(url).set(auth);
    expect(get.status).toBe(404);
    expect(get.body.error.code).toBe('NOT_FOUND');
    expect((await api().patch(url).set(auth).send({ priceCents: 10 })).status).toBe(404);
    expect(
      (await api().patch(`${url}/availability`).set(auth).send({ isAvailable: false })).status,
    ).toBe(404);
    expect((await api().delete(url).set(auth)).status).toBe(404);

    const untouched = await MenuItem.findById(theirs.id);
    expect(untouched).toMatchObject({
      name: 'Their Item',
      priceCents: 900,
      isAvailable: true,
      isDeleted: false,
    });
  });
});

describe('menu categories', () => {
  it('lists categories by sortOrder with counts of non-deleted items', async () => {
    const { restaurant, auth, categoryId } = await setup();
    await Restaurant.updateOne(
      { _id: restaurant._id },
      {
        $push: {
          menuCategories: {
            $each: [
              { name: 'Drinks', sortOrder: 2 },
              { name: 'Breakfast', sortOrder: 1 },
            ],
          },
        },
      },
    );
    await createMenuItem(restaurant);
    await createMenuItem(restaurant);
    await createMenuItem(restaurant, { isDeleted: true });

    const res = await api().get(`${BASE}/menu-categories`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((c) => [c.name, c.sortOrder, c.itemCount])).toEqual([
      ['Mains', 0, 2],
      ['Breakfast', 1, 0],
      ['Drinks', 2, 0],
    ]);
    expect(res.body.data[0].id).toBe(categoryId);
  });

  it('creates (201), renames and reorders a category', async () => {
    const { auth } = await setup();
    const created = await api()
      .post(`${BASE}/menu-categories`)
      .set(auth)
      .send({ name: ' Drinks ' });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ name: 'Drinks', sortOrder: 1, itemCount: 0 });
    const { id } = created.body.data;

    const patched = await api()
      .patch(`${BASE}/menu-categories/${id}`)
      .set(auth)
      .send({ name: 'Cold drinks', sortOrder: 5 });
    expect(patched.status).toBe(200);
    expect(patched.body.data).toMatchObject({ id, name: 'Cold drinks', sortOrder: 5 });

    // Keeping its own name (different case) is not a conflict.
    const same = await api()
      .patch(`${BASE}/menu-categories/${id}`)
      .set(auth)
      .send({ name: 'COLD DRINKS' });
    expect(same.status).toBe(200);

    const bad = await api().post(`${BASE}/menu-categories`).set(auth).send({ name: '' });
    expect(bad.status).toBe(400);
  });

  it('rejects duplicate names case-insensitively (409)', async () => {
    const { auth } = await setup();
    const res = await api().post(`${BASE}/menu-categories`).set(auth).send({ name: 'mains' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');

    const drinks = await api().post(`${BASE}/menu-categories`).set(auth).send({ name: 'Drinks' });
    const rename = await api()
      .patch(`${BASE}/menu-categories/${drinks.body.data.id}`)
      .set(auth)
      .send({ name: 'MAINS' });
    expect(rename.status).toBe(409);
  });

  it('allows at most 20 categories', async () => {
    const { auth } = await setup(); // starts with 1
    for (let i = 1; i < 20; i += 1) {
      const res = await api()
        .post(`${BASE}/menu-categories`)
        .set(auth)
        .send({ name: `Cat ${i}` });
      expect(res.status).toBe(201);
    }
    const res = await api()
      .post(`${BASE}/menu-categories`)
      .set(auth)
      .send({ name: 'One too many' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('refuses to delete a category with items (409), allows it once they are deleted', async () => {
    const { restaurant, auth, categoryId } = await setup();
    const item = await createMenuItem(restaurant);

    const blocked = await api().delete(`${BASE}/menu-categories/${categoryId}`).set(auth);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('CONFLICT');

    await api().delete(`${BASE}/menu-items/${item.id}`).set(auth);
    const res = await api().delete(`${BASE}/menu-categories/${categoryId}`).set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({});
    const fresh = await Restaurant.findById(restaurant._id);
    expect(fresh.menuCategories).toHaveLength(0);
  });

  it("tenant isolation: another restaurant's category is 404; malformed id is 404", async () => {
    const { auth, other } = await setup();
    const theirs = other.menuCategories[0]._id.toString();

    expect(
      (await api().patch(`${BASE}/menu-categories/${theirs}`).set(auth).send({ name: 'Mine now' }))
        .status,
    ).toBe(404);
    expect((await api().delete(`${BASE}/menu-categories/${theirs}`).set(auth)).status).toBe(404);
    expect((await api().delete(`${BASE}/menu-categories/nope`).set(auth)).status).toBe(404);

    const fresh = await Restaurant.findById(other._id);
    expect(fresh.menuCategories.map((c) => c.name)).toEqual(['Mains']);
  });
});
