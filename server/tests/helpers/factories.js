const mongoose = require('mongoose');
const { User, Restaurant, MenuItem } = require('../../src/models');
const { hashPassword } = require('../../src/services/auth.service');

const PASSWORD = 'Test1234';
let n = 0;
const seq = () => {
  n += 1;
  return n;
};

const allWeek = (open = '00:00', close = '00:00') =>
  [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open, close, closed: false }));

async function createRestaurant(overrides = {}) {
  const i = seq();
  const categoryId = new mongoose.Types.ObjectId();
  return Restaurant.create({
    name: `Test Kitchen ${i}`,
    slug: `test-kitchen-${i}`,
    cuisines: ['somali'],
    phone: `+25263410${String(i).padStart(4, '0')}`,
    address: { city: 'Borama', district: 'Sheikh Osman', landmark: 'Near the mosque' },
    openingHours: allWeek(), // open 24 hours
    fulfillment: {
      pickupEnabled: true,
      deliveryEnabled: true,
      deliveryFeeCents: 100,
      minOrderCents: 0,
    },
    paymentMethods: {
      zaad: { enabled: true, merchantNumber: 'DEMO-ZAAD-1' },
      edahab: { enabled: false },
      cash: { enabled: true },
    },
    menuCategories: [{ _id: categoryId, name: 'Mains', sortOrder: 0 }],
    ...overrides,
  });
}

async function createMenuItem(restaurant, overrides = {}) {
  return MenuItem.create({
    restaurant: restaurant._id,
    categoryId: restaurant.menuCategories[0]._id,
    name: `Item ${seq()}`,
    priceCents: 500,
    ...overrides,
  });
}

async function createCustomer(overrides = {}) {
  const i = seq();
  return User.create({
    name: `Customer ${i}`,
    phone: `+25263400${String(i).padStart(4, '0')}`,
    passwordHash: await hashPassword(PASSWORD),
    role: 'customer',
    ...overrides,
  });
}

async function createAdmin(restaurant, overrides = {}) {
  const i = seq();
  return User.create({
    name: `Admin ${i}`,
    phone: `+25263700${String(i).padStart(4, '0')}`,
    passwordHash: await hashPassword(PASSWORD),
    role: 'admin',
    restaurant: restaurant._id,
    ...overrides,
  });
}

module.exports = {
  PASSWORD,
  allWeek,
  createRestaurant,
  createMenuItem,
  createCustomer,
  createAdmin,
};
