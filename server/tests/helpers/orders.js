// Shared helpers for order/payment tests (Main Agent).
const request = require('supertest');
const { bearer } = require('./auth');

let keySeq = 0;
const newKey = () => {
  keySeq += 1;
  return `test-key-${Date.now()}-${keySeq}`;
};

function orderBody(restaurant, items, overrides = {}) {
  return {
    restaurantId: restaurant.id,
    items: items.map(([item, quantity = 1]) => ({ menuItemId: item.id, quantity })),
    fulfillmentType: 'delivery',
    deliveryAddress: { label: 'Home', district: 'Sheikh Osman', landmark: 'Near the main mosque' },
    contact: { name: 'Amina Yusuf', phone: '0634000001' },
    paymentMethod: 'zaad',
    ...overrides,
  };
}

/** POST /orders and return the response. */
function placeOrder(app, customer, body, key = newKey()) {
  return request(app)
    .post('/api/v1/orders')
    .set(bearer(customer))
    .set('Idempotency-Key', key)
    .send(body);
}

module.exports = { newKey, orderBody, placeOrder };
