const mongoose = require('mongoose');
const { useTestDb } = require('../helpers/db');
const { allWeek, createRestaurant, createMenuItem } = require('../helpers/factories');
const catalog = require('../../src/queries/catalog.queries');

useTestDb();

// Africa/Mogadishu is UTC+3 all year.
const local = (isoLocal) => new Date(`${isoLocal}+03:00`);

describe('escapeRegex', () => {
  it('escapes every regex metacharacter', () => {
    const raw = '.*+?^${}()|[]\\';
    const re = new RegExp(catalog.escapeRegex(raw));
    expect(re.test(raw)).toBe(true);
    expect(re.test('anything else')).toBe(false);
  });
});

describe('listRestaurants', () => {
  it('returns active restaurants and total, featured first then rating', async () => {
    const a = await createRestaurant({ rating: { average: 4, count: 3 } });
    const b = await createRestaurant({ isFeatured: true, rating: { average: 1, count: 1 } });
    await createRestaurant({ isActive: false });
    const { restaurants, total } = await catalog.listRestaurants({ page: 1, limit: 20 });
    expect(total).toBe(2);
    expect(restaurants.map((r) => String(r._id))).toEqual([b.id, a.id]);
  });

  it('openNow handles overnight hours (18:00–02:00) in Africa/Mogadishu', async () => {
    const overnight = await createRestaurant({ openingHours: allWeek('18:00', '02:00') });
    await createRestaurant({ openingHours: allWeek('08:00', '17:00') });

    const ids = async (now) =>
      (await catalog.listRestaurants({ openNow: true, now })).restaurants.map((r) => String(r._id));

    expect(await ids(local('2026-12-08T23:30:00'))).toEqual([overnight.id]);
    expect(await ids(local('2026-12-09T00:30:00'))).toEqual([overnight.id]);
    expect(await ids(local('2026-12-09T02:30:00'))).toEqual([]);
    expect((await ids(local('2026-12-09T12:00:00'))).length).toBe(1);
  });

  it('openNow respects a closed day and the manual toggle', async () => {
    const tuesday = local('2026-12-08T12:00:00'); // 2026-12-08 is a Tuesday
    const closedTuesday = allWeek('08:00', '22:00').map((h) => ({ ...h, closed: h.day === 2 }));
    await createRestaurant({ openingHours: closedTuesday });
    await createRestaurant({ isAcceptingOrders: false });
    const open = await createRestaurant();
    const { restaurants, total } = await catalog.listRestaurants({ openNow: true, now: tuesday });
    expect(total).toBe(1);
    expect(String(restaurants[0]._id)).toBe(open.id);
  });
});

describe('item lists', () => {
  it('popularItems and offerItems add restaurantName and hide inactive/deleted/unavailable', async () => {
    const r = await createRestaurant({ name: 'Q Place' });
    const hidden = await createRestaurant({ isActive: false });
    const a = await createMenuItem(r, { orderCount: 5, priceCents: 300, compareAtPriceCents: 500 });
    await createMenuItem(r, { orderCount: 9, isAvailable: false });
    await createMenuItem(hidden, { orderCount: 9, priceCents: 300, compareAtPriceCents: 500 });

    const popular = await catalog.popularItems(10);
    expect(popular.map((i) => String(i._id))).toEqual([a.id]);
    expect(popular[0].restaurantName).toBe('Q Place');

    const offers = await catalog.offerItems(10);
    expect(offers.map((i) => String(i._id))).toEqual([a.id]);
  });

  it('visibleMenuItemById returns null for deleted items, inactive restaurants and bad ids', async () => {
    const r = await createRestaurant();
    const hidden = await createRestaurant({ isActive: false });
    const ok = await createMenuItem(r);
    const deleted = await createMenuItem(r, { isDeleted: true });
    const orphan = await createMenuItem(hidden);

    const found = await catalog.visibleMenuItemById(ok.id);
    expect(String(found.item._id)).toBe(ok.id);
    expect(String(found.restaurant._id)).toBe(r.id);
    expect(await catalog.visibleMenuItemById(deleted.id)).toBeNull();
    expect(await catalog.visibleMenuItemById(orphan.id)).toBeNull();
    expect(await catalog.visibleMenuItemById('bad')).toBeNull();
  });
});

describe('searchAll', () => {
  it('matches name or description literally', async () => {
    const r = await createRestaurant({ name: 'Plain', description: 'Fresh mango juice' });
    const item = await createMenuItem(r, { name: 'Mango shake' });
    const res = await catalog.searchAll('MANGO', 10);
    expect(res.restaurants.map((x) => String(x._id))).toEqual([r.id]);
    expect(res.items.map((x) => String(x._id))).toEqual([item.id]);
    expect(await catalog.searchAll('m.ngo', 10)).toEqual({ restaurants: [], items: [] });
  });
});

describe('restaurantMenu', () => {
  it('sorts categories and items and skips items in unknown categories', async () => {
    const c1 = new mongoose.Types.ObjectId();
    const c2 = new mongoose.Types.ObjectId();
    const r = await createRestaurant({
      menuCategories: [
        { _id: c1, name: 'Later', sortOrder: 5 },
        { _id: c2, name: 'First', sortOrder: 0 },
      ],
    });
    const b = await createMenuItem(r, { categoryId: c2, name: 'Bb', sortOrder: 1 });
    const a = await createMenuItem(r, { categoryId: c2, name: 'Aa', sortOrder: 1 });
    const z = await createMenuItem(r, { categoryId: c2, name: 'Zz', sortOrder: 0 });
    await createMenuItem(r, { categoryId: new mongoose.Types.ObjectId(), name: 'Orphan' });

    const menu = await catalog.restaurantMenu(r.id);
    expect(menu.categories.map((c) => c.name)).toEqual(['First', 'Later']);
    expect(menu.categories[0].items.map((i) => String(i._id))).toEqual([z.id, a.id, b.id]);
    expect(menu.categories[1].items).toEqual([]);
  });

  it('returns null for inactive or unknown restaurants', async () => {
    const hidden = await createRestaurant({ isActive: false });
    expect(await catalog.restaurantMenu(hidden.id)).toBeNull();
    expect(await catalog.restaurantMenu(new mongoose.Types.ObjectId().toString())).toBeNull();
  });
});
