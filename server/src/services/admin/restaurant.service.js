// S2-06: settings of the admin's own restaurant. Business rules (at least one fulfillment type,
// at least one payment method, merchant number when a wallet is enabled, 7 opening-hour entries)
// are enforced by the Restaurant model; its ValidationError becomes 400 with details.
const ApiError = require('../../utils/ApiError');
const { Restaurant } = require('../../models');
const { forgetRestaurantNames } = require('../../queries/catalog.queries');

async function getRestaurant(restaurantId) {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  return restaurant;
}

// '' clears an optional text field.
const orUnset = (v) => (v === '' ? undefined : v);

async function updateProfile(restaurantId, data) {
  const restaurant = await getRestaurant(restaurantId);
  const { address, email, ...rest } = data;
  for (const [key, value] of Object.entries(rest)) {
    if (value !== undefined) restaurant.set(key, value);
  }
  if (email !== undefined) restaurant.set('email', orUnset(email));
  if (address) {
    for (const [key, value] of Object.entries(address)) {
      if (value !== undefined) restaurant.set(`address.${key}`, orUnset(value));
    }
  }
  await restaurant.save();
  forgetRestaurantNames();
  return restaurant;
}

async function setAvailability(restaurantId, isAcceptingOrders) {
  const restaurant = await getRestaurant(restaurantId);
  restaurant.isAcceptingOrders = isAcceptingOrders;
  await restaurant.save();
  return restaurant;
}

async function updateFulfillment(restaurantId, data) {
  const restaurant = await getRestaurant(restaurantId);
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    restaurant.set(`fulfillment.${key}`, key === 'deliveryAreaNote' ? orUnset(value) : value);
  }
  await restaurant.save();
  return restaurant;
}

async function updatePaymentMethods(restaurantId, data) {
  const restaurant = await getRestaurant(restaurantId);
  for (const method of ['zaad', 'edahab']) {
    const wallet = data[method];
    if (!wallet) continue;
    restaurant.set(`paymentMethods.${method}.enabled`, wallet.enabled);
    if (wallet.merchantNumber !== undefined) {
      restaurant.set(`paymentMethods.${method}.merchantNumber`, orUnset(wallet.merchantNumber));
    }
  }
  if (data.cash) restaurant.set('paymentMethods.cash.enabled', data.cash.enabled);
  await restaurant.save();
  return restaurant;
}

module.exports = {
  getRestaurant,
  updateProfile,
  setAvailability,
  updateFulfillment,
  updatePaymentMethods,
};
