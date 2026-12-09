/**
 * Order state machine (SYSTEM_ARCHITECTURE §4). The only place that knows which status
 * changes are allowed, by whom, and under what conditions.
 */
const ApiError = require('../utils/ApiError');
const { ORDER_STATUS: S, FULFILLMENT_TYPES } = require('../constants');

// from → to → roles allowed
const TRANSITIONS = {
  [S.PENDING]: { [S.ACCEPTED]: ['admin'], [S.REJECTED]: ['admin'], [S.CANCELLED]: ['customer'] },
  [S.ACCEPTED]: { [S.PREPARING]: ['admin'], [S.CANCELLED]: ['admin'] },
  [S.PREPARING]: {
    [S.READY_FOR_PICKUP]: ['admin'],
    [S.OUT_FOR_DELIVERY]: ['admin'],
    [S.CANCELLED]: ['admin'],
  },
  [S.READY_FOR_PICKUP]: { [S.COMPLETED]: ['admin'] },
  [S.OUT_FOR_DELIVERY]: { [S.COMPLETED]: ['admin'] },
};

function canTransition(from, to, role) {
  return Boolean(TRANSITIONS[from]?.[to]?.includes(role));
}

/**
 * Throws 409 INVALID_STATUS_TRANSITION when not allowed, 400 when a reason is missing.
 * Payment conditions for `completed` are checked by order.service (it may confirm cash).
 */
function assertTransition(order, to, role, { reason } = {}) {
  if (!canTransition(order.status, to, role)) {
    throw ApiError.invalidTransition(`An order that is ${order.status} cannot become ${to}`);
  }
  if (to === S.READY_FOR_PICKUP && order.fulfillmentType !== FULFILLMENT_TYPES.PICKUP) {
    throw ApiError.invalidTransition('Delivery orders go out for delivery, not ready for pickup');
  }
  if (to === S.OUT_FOR_DELIVERY && order.fulfillmentType !== FULFILLMENT_TYPES.DELIVERY) {
    throw ApiError.invalidTransition('Pickup orders become ready for pickup, not out for delivery');
  }
  const needsReason = to === S.REJECTED || (to === S.CANCELLED && role === 'admin');
  if (needsReason && !(reason && reason.trim())) {
    throw ApiError.badRequest('A reason is required', [{ path: 'reason', message: 'Required' }]);
  }
}

module.exports = { TRANSITIONS, canTransition, assertTransition };
