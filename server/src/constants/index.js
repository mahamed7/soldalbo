const ROLES = Object.freeze({ CUSTOMER: 'customer', ADMIN: 'admin' });

const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  PREPARING: 'preparing',
  READY_FOR_PICKUP: 'ready_for_pickup',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
});

const ACTIVE_ORDER_STATUSES = Object.freeze([
  ORDER_STATUS.PENDING,
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY_FOR_PICKUP,
  ORDER_STATUS.OUT_FOR_DELIVERY,
]);

const FINAL_ORDER_STATUSES = Object.freeze([
  ORDER_STATUS.COMPLETED,
  ORDER_STATUS.REJECTED,
  ORDER_STATUS.CANCELLED,
]);

const FULFILLMENT_TYPES = Object.freeze({ PICKUP: 'pickup', DELIVERY: 'delivery' });

const PAYMENT_METHODS = Object.freeze({ ZAAD: 'zaad', EDAHAB: 'edahab', CASH: 'cash' });

const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PROCESSING: 'processing',
  SUBMITTED: 'submitted',
  CONFIRMED: 'confirmed',
  REJECTED: 'rejected',
  REFUNDED: 'refunded',
});

const CUISINES = Object.freeze([
  { key: 'somali', label: 'Somali' },
  { key: 'grill', label: 'Grill' },
  { key: 'fast_food', label: 'Fast food' },
  { key: 'cafe', label: 'Cafe' },
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'juice_desserts', label: 'Juice & desserts' },
]);
const CUISINE_KEYS = Object.freeze(CUISINES.map((c) => c.key));

const values = (obj) => Object.freeze(Object.values(obj));

module.exports = {
  ROLES,
  ROLE_VALUES: values(ROLES),
  ORDER_STATUS,
  ORDER_STATUS_VALUES: values(ORDER_STATUS),
  ACTIVE_ORDER_STATUSES,
  FINAL_ORDER_STATUSES,
  FULFILLMENT_TYPES,
  FULFILLMENT_TYPE_VALUES: values(FULFILLMENT_TYPES),
  PAYMENT_METHODS,
  PAYMENT_METHOD_VALUES: values(PAYMENT_METHODS),
  PAYMENT_STATUS,
  PAYMENT_STATUS_VALUES: values(PAYMENT_STATUS),
  CUISINES,
  CUISINE_KEYS,
};
