const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../../src/app');
const { useTestDb } = require('../helpers/db');
const { allWeek, createRestaurant, createMenuItem } = require('../helpers/factories');
const { CUISINES } = require('../../src/constants');

useTestDb();
const app = createApp();
const get = (path) => request(app).get(`/api/v1${path}`);

const closedAllWeek = () => allWeek().map((h) => ({ ...h, closed: true }));
const missingId = () => new mongoose.Types.ObjectId().toString();

describe('GET /meta/cuisines', () => {
  it('returns the cuisine list', async () => {
    const res = await get('/meta/cuisines');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: CUISINES.map((c) => ({ ...c })) });
  });
});

describe('GET /restaurants', () => {
  it('lists active restaurants as RestaurantSummary, featured first then by rating', async () => {
    const low = await createRestaurant({ name: 'Low Rated', rating: { average: 3.1, count: 4 } });
    const high = await createRestaurant({ name: 'High Rated', rating: { average: 4.8, count: 9 } });
    const featured = await createRestaurant({
      name: 'Featured Place',
      isFeatured: true,
      rating: { average: 2.0, count: 1 },
    });
    await createRestaurant({
      name: 'Hidden Place',
      isActive: false,
      rating: { average: 5, count: 50 },
    });

    const res = await get('/restaurants');
    expect(res.status).toBe(200);
    expect(res.body.data.map((r) => r.id)).toEqual([featured.id, high.id, low.id]);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 3, totalPages: 1 });

    const summary = res.body.data[1];
    expect(Object.keys(summary).sort()).toEqual(
      [
        'id',
        'name',
        'slug',
        'coverImageUrl',
        'logoUrl',
        'cuisines',
        'rating',
        'avgPrepMinutes',
        'pickupEnabled',
        'deliveryEnabled',
        'deliveryFeeCents',
        'isOpenNow',
        'isFeatured',
        'address',
      ].sort(),
    );
    expect(summary).toMatchObject({
      name: 'High Rated',
      rating: { average: 4.8, count: 9 },
      isOpenNow: true,
      address: { district: 'Sheikh Osman', city: 'Borama' },
    });
  });

  it('paginates with meta', async () => {
    for (let i = 0; i < 5; i += 1) await createRestaurant();
    const res = await get('/restaurants?page=2&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });

  it('filters by search (name or description, case-insensitive)', async () => {
    const a = await createRestaurant({ name: 'Cadaado Grill' });
    const b = await createRestaurant({ name: 'Other', description: 'Best grill in town' });
    await createRestaurant({ name: 'Juice Bar' });
    const res = await get('/restaurants?search=GRILL');
    expect(res.body.data.map((r) => r.id).sort()).toEqual([a.id, b.id].sort());
  });

  it('treats search text literally (no regex injection)', async () => {
    await createRestaurant({ name: 'Plain Name' });
    const dotStar = await get(`/restaurants?search=${encodeURIComponent('.*')}`);
    expect(dotStar.status).toBe(200);
    expect(dotStar.body.data).toEqual([]);

    const special = await createRestaurant({ name: 'Cafe (24/7) + more' });
    const literal = await get(`/restaurants?search=${encodeURIComponent('(24/7) +')}`);
    expect(literal.body.data.map((r) => r.id)).toEqual([special.id]);

    const broken = await get(`/restaurants?search=${encodeURIComponent('[')}`);
    expect(broken.status).toBe(200);
  });

  it('filters by cuisine and fulfillment', async () => {
    const grill = await createRestaurant({ cuisines: ['grill', 'somali'] });
    const pickupOnly = await createRestaurant({
      cuisines: ['cafe'],
      fulfillment: { pickupEnabled: true, deliveryEnabled: false },
    });

    const byCuisine = await get('/restaurants?cuisine=grill');
    expect(byCuisine.body.data.map((r) => r.id)).toEqual([grill.id]);

    const delivery = await get('/restaurants?fulfillment=delivery');
    expect(delivery.body.data.map((r) => r.id)).toEqual([grill.id]);

    const pickup = await get('/restaurants?fulfillment=pickup');
    expect(pickup.body.data.map((r) => r.id).sort()).toEqual([grill.id, pickupOnly.id].sort());
  });

  it('filters by openNow (opening hours and the manual toggle) and paginates after filtering', async () => {
    const open1 = await createRestaurant({ rating: { average: 4, count: 1 } });
    const open2 = await createRestaurant({ rating: { average: 3, count: 1 } });
    await createRestaurant({ openingHours: closedAllWeek(), rating: { average: 5, count: 1 } });
    await createRestaurant({ isAcceptingOrders: false, rating: { average: 4.5, count: 1 } });

    const all = await get('/restaurants');
    expect(all.body.meta.total).toBe(4);

    const res = await get('/restaurants?openNow=true');
    expect(res.body.data.map((r) => r.id)).toEqual([open1.id, open2.id]);
    expect(res.body.data.every((r) => r.isOpenNow)).toBe(true);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 });

    const page2 = await get('/restaurants?openNow=1&limit=1&page=2');
    expect(page2.body.data.map((r) => r.id)).toEqual([open2.id]);
    expect(page2.body.meta).toEqual({ page: 2, limit: 1, total: 2, totalPages: 2 });

    const notFiltered = await get('/restaurants?openNow=false');
    expect(notFiltered.body.meta.total).toBe(4);
  });

  it('sorts by rating, fastest prep, or delivery fee', async () => {
    const slowCheap = await createRestaurant({
      name: 'Slow Cheap',
      rating: { average: 4.9, count: 10 },
      fulfillment: { avgPrepMinutes: 40, deliveryFeeCents: 50 },
    });
    const fastPricy = await createRestaurant({
      name: 'Fast Pricy',
      isFeatured: true,
      rating: { average: 3.5, count: 2 },
      fulfillment: { avgPrepMinutes: 10, deliveryFeeCents: 300 },
    });

    const byRating = await get('/restaurants?sort=rating');
    expect(byRating.body.data.map((r) => r.id)).toEqual([slowCheap.id, fastPricy.id]);

    const byFastest = await get('/restaurants?sort=fastest');
    expect(byFastest.body.data.map((r) => r.id)).toEqual([fastPricy.id, slowCheap.id]);

    const byFee = await get('/restaurants?sort=delivery_fee');
    expect(byFee.body.data.map((r) => r.id)).toEqual([slowCheap.id, fastPricy.id]);
  });

  it.each([
    ['cuisine=pizza', 'cuisine'],
    ['fulfillment=drone', 'fulfillment'],
    ['openNow=yes', 'openNow'],
    ['sort=cheapest', 'sort'],
    ['limit=51', 'limit'],
    ['page=0', 'page'],
  ])('rejects %s with 400', async (query, path) => {
    const res = await get(`/restaurants?${query}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].path).toBe(path);
  });
});

describe('GET /restaurants/featured', () => {
  it('returns active featured restaurants only, honouring limit ≤ 10', async () => {
    const f1 = await createRestaurant({ isFeatured: true, rating: { average: 4, count: 2 } });
    const f2 = await createRestaurant({ isFeatured: true, rating: { average: 4.5, count: 2 } });
    await createRestaurant({ isFeatured: true, isActive: false });
    await createRestaurant();

    const res = await get('/restaurants/featured');
    expect(res.status).toBe(200);
    expect(res.body.data.map((r) => r.id)).toEqual([f2.id, f1.id]);
    expect(res.body.meta).toBeUndefined();

    const one = await get('/restaurants/featured?limit=1');
    expect(one.body.data).toHaveLength(1);

    const tooMany = await get('/restaurants/featured?limit=11');
    expect(tooMany.status).toBe(400);
  });
});

describe('GET /restaurants/:id', () => {
  it('returns the full Restaurant shape', async () => {
    const r = await createRestaurant({
      description: 'Rice and goat',
      menuCategories: [
        { name: 'Drinks', sortOrder: 2 },
        { name: 'Mains', sortOrder: 1 },
      ],
    });
    const res = await get(`/restaurants/${r.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: r.id,
      description: 'Rice and goat',
      phone: r.phone,
      minOrderCents: 0,
      isOpenNow: true,
      paymentMethods: {
        zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-1' },
        edahab: { enabled: false },
        cash: { enabled: true },
      },
    });
    expect(res.body.data.openingHours).toHaveLength(7);
    expect(res.body.data.menuCategories.map((c) => c.name)).toEqual(['Mains', 'Drinks']);
  });

  it('returns 404 for an inactive restaurant, an unknown id and a malformed id', async () => {
    const hidden = await createRestaurant({ isActive: false });
    for (const id of [hidden.id, missingId(), 'not-an-id', '123']) {
      const res = await get(`/restaurants/${id}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    }
  });
});

describe('GET /restaurants/:id/menu', () => {
  it('groups items by category in sort order, keeps unavailable and drops deleted items', async () => {
    const drinksId = new mongoose.Types.ObjectId();
    const mainsId = new mongoose.Types.ObjectId();
    const emptyId = new mongoose.Types.ObjectId();
    const r = await createRestaurant({
      menuCategories: [
        { _id: drinksId, name: 'Drinks', sortOrder: 2 },
        { _id: mainsId, name: 'Mains', sortOrder: 1 },
        { _id: emptyId, name: 'Desserts', sortOrder: 3 },
      ],
    });
    const tea = await createMenuItem(r, { categoryId: drinksId, name: 'Shaah', sortOrder: 0 });
    const rice = await createMenuItem(r, { categoryId: mainsId, name: 'Bariis', sortOrder: 2 });
    const goat = await createMenuItem(r, {
      categoryId: mainsId,
      name: 'Hilib Ari',
      sortOrder: 1,
      isAvailable: false,
    });
    await createMenuItem(r, { categoryId: mainsId, name: 'Old Dish', isDeleted: true });
    await createMenuItem(await createRestaurant(), { name: 'Elsewhere' });

    const res = await get(`/restaurants/${r.id}/menu`);
    expect(res.status).toBe(200);
    const { categories } = res.body.data;
    expect(categories.map((c) => [c.id, c.name])).toEqual([
      [mainsId.toString(), 'Mains'],
      [drinksId.toString(), 'Drinks'],
      [emptyId.toString(), 'Desserts'],
    ]);
    expect(categories[0].items.map((i) => i.id)).toEqual([goat.id, rice.id]);
    expect(categories[0].items[0]).toEqual({
      id: goat.id,
      restaurant: r.id,
      categoryId: mainsId.toString(),
      name: 'Hilib Ari',
      description: '',
      priceCents: 500,
      imageUrl: '',
      isAvailable: false,
    });
    expect(categories[1].items.map((i) => i.id)).toEqual([tea.id]);
    expect(categories[2].items).toEqual([]);
  });

  it('returns 404 for an inactive restaurant or bad id', async () => {
    const hidden = await createRestaurant({ isActive: false });
    expect((await get(`/restaurants/${hidden.id}/menu`)).status).toBe(404);
    expect((await get('/restaurants/zzz/menu')).status).toBe(404);
  });
});

describe('GET /menu-items', () => {
  it('lists available items with cuisine, offersOnly, and sort filters', async () => {
    const grill = await createRestaurant({ name: 'Grill Spot', cuisines: ['grill'] });
    const cafe = await createRestaurant({ name: 'Cafe Spot', cuisines: ['cafe'] });
    const hidden = await createRestaurant({ name: 'Hidden', cuisines: ['grill'], isActive: false });
    const cheapDeal = await createMenuItem(grill, {
      name: 'Cheap Deal',
      priceCents: 200,
      compareAtPriceCents: 300,
      orderCount: 1,
    });
    const priceyPopular = await createMenuItem(grill, {
      name: 'Pricey Popular',
      priceCents: 900,
      orderCount: 20,
    });
    const tea = await createMenuItem(cafe, { name: 'Shaah', priceCents: 100, orderCount: 5 });
    await createMenuItem(grill, { name: 'Unavailable', isAvailable: false });
    await createMenuItem(hidden, { name: 'Hidden Dish' });

    const all = await get('/menu-items');
    expect(all.status).toBe(200);
    expect(all.body.data.map((i) => i.id)).toEqual([priceyPopular.id, tea.id, cheapDeal.id]);
    expect(all.body.meta).toEqual({ page: 1, limit: 20, total: 3, totalPages: 1 });

    const byCuisine = await get('/menu-items?cuisine=grill&sort=price_asc');
    expect(byCuisine.body.data.map((i) => i.id)).toEqual([cheapDeal.id, priceyPopular.id]);

    const offers = await get('/menu-items?offersOnly=true');
    expect(offers.body.data.map((i) => i.id)).toEqual([cheapDeal.id]);
  });
});

describe('GET /menu-items/popular and /menu-items/offers', () => {
  it('popular: available, not deleted, active restaurants, by orderCount desc, with restaurantName', async () => {
    const r = await createRestaurant({ name: 'Popular Spot' });
    const hidden = await createRestaurant({ isActive: false });
    const top = await createMenuItem(r, { orderCount: 50 });
    const mid = await createMenuItem(r, { orderCount: 10 });
    await createMenuItem(r, { orderCount: 99, isAvailable: false });
    await createMenuItem(r, { orderCount: 98, isDeleted: true });
    await createMenuItem(hidden, { orderCount: 97 });

    const res = await get('/menu-items/popular');
    expect(res.status).toBe(200);
    expect(res.body.data.map((i) => i.id)).toEqual([top.id, mid.id]);
    expect(res.body.data[0]).toMatchObject({ restaurant: r.id, restaurantName: 'Popular Spot' });

    const limited = await get('/menu-items/popular?limit=1');
    expect(limited.body.data.map((i) => i.id)).toEqual([top.id]);
    expect((await get('/menu-items/popular?limit=0')).status).toBe(400);
  });

  it('offers: compareAtPriceCents above priceCents, with restaurantName', async () => {
    const r = await createRestaurant({ name: 'Deal House' });
    const hidden = await createRestaurant({ isActive: false });
    const deal = await createMenuItem(r, { priceCents: 400, compareAtPriceCents: 600 });
    await createMenuItem(r, { priceCents: 400 });
    await createMenuItem(r, { priceCents: 400, compareAtPriceCents: 600, isDeleted: true });
    await createMenuItem(hidden, { priceCents: 400, compareAtPriceCents: 600 });

    const res = await get('/menu-items/offers');
    expect(res.status).toBe(200);
    expect(res.body.data.map((i) => i.id)).toEqual([deal.id]);
    expect(res.body.data[0]).toMatchObject({
      priceCents: 400,
      compareAtPriceCents: 600,
      restaurantName: 'Deal House',
    });
  });
});

describe('GET /menu-items/:id', () => {
  it('returns the MenuItem with restaurant as RestaurantSummary', async () => {
    const r = await createRestaurant({ name: 'Item Home' });
    const item = await createMenuItem(r, { name: 'Sambuus', isAvailable: false });
    const res = await get(`/menu-items/${item.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: item.id,
      name: 'Sambuus',
      isAvailable: false,
      restaurant: { id: r.id, name: 'Item Home', isOpenNow: true },
    });
  });

  it('returns 404 for a deleted item, an inactive restaurant and bad ids', async () => {
    const r = await createRestaurant();
    const hidden = await createRestaurant({ isActive: false });
    const deleted = await createMenuItem(r, { isDeleted: true });
    const orphaned = await createMenuItem(hidden);
    for (const id of [deleted.id, orphaned.id, missingId(), 'nope']) {
      const res = await get(`/menu-items/${id}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    }
  });
});

describe('GET /search', () => {
  it('returns matching restaurants and items', async () => {
    const r = await createRestaurant({ name: 'Bariis House' });
    const other = await createRestaurant({ name: 'Somewhere Else' });
    const hidden = await createRestaurant({ name: 'Bariis Hidden', isActive: false });
    const item = await createMenuItem(other, { name: 'Bariis iyo Hilib' });
    await createMenuItem(other, { name: 'Bariis Deleted', isDeleted: true });
    await createMenuItem(hidden, { name: 'Bariis Inactive' });

    const res = await get('/search?q=bariis');
    expect(res.status).toBe(200);
    expect(res.body.data.restaurants.map((x) => x.id)).toEqual([r.id]);
    expect(res.body.data.items.map((x) => x.id)).toEqual([item.id]);
    expect(res.body.data.items[0].restaurantName).toBe('Somewhere Else');
  });

  it('escapes regex characters in q', async () => {
    const r = await createRestaurant({ name: 'Any Name' });
    await createMenuItem(r, { name: 'Any Item' });
    const res = await get(`/search?q=${encodeURIComponent('.*')}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ restaurants: [], items: [] });
  });

  it('needs q with at least 2 characters', async () => {
    for (const path of ['/search', '/search?q=a', '/search?q=%20%20a%20']) {
      const res = await get(path);
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].path).toBe('q');
    }
  });

  it('honours limit for each list', async () => {
    for (let i = 0; i < 3; i += 1) {
      const r = await createRestaurant({ name: `Grill ${i}` });
      await createMenuItem(r, { name: `Grill plate ${i}` });
    }
    const res = await get('/search?q=grill&limit=2');
    expect(res.body.data.restaurants).toHaveLength(2);
    expect(res.body.data.items).toHaveLength(2);
  });
});
