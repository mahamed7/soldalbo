import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  clearPendingOrderAttempt,
  loadPendingOrderAttempt,
  orderCartFingerprint,
  savePendingOrderAttempt,
  type PendingOrderAttempt,
} from '../pendingOrderStore';

jest.mock('@react-native-async-storage/async-storage', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@react-native-async-storage/async-storage/jest/async-storage-mock');
});

const attempt: PendingOrderAttempt = {
  userId: 'customer-1',
  idempotencyKey: 'order-attempt-1234',
  body: {
    restaurantId: 'restaurant-1',
    items: [{ menuItemId: 'item-1', quantity: 2 }],
    fulfillmentType: 'pickup',
    contact: { name: 'Ayaan', phone: '+252634000001' },
    paymentMethod: 'cash',
  },
  cartFingerprint: 'cart-signature',
  createdAt: 1,
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('pending order recovery storage', () => {
  it('stores the exact request and idempotency key for the owning customer', async () => {
    await savePendingOrderAttempt(attempt);

    await expect(loadPendingOrderAttempt('customer-1')).resolves.toEqual(attempt);
    await expect(loadPendingOrderAttempt('another-customer')).resolves.toBeNull();
  });

  it('removes an attempt after it has been safely resolved', async () => {
    await savePendingOrderAttempt(attempt);
    await clearPendingOrderAttempt('customer-1');

    await expect(loadPendingOrderAttempt('customer-1')).resolves.toBeNull();
  });

  it('discards malformed persisted data', async () => {
    await AsyncStorage.setItem('sodalbo.pending-order.v1.customer-1', '{bad json');

    await expect(loadPendingOrderAttempt('customer-1')).resolves.toBeNull();
    await expect(AsyncStorage.getItem('sodalbo.pending-order.v1.customer-1')).resolves.toBeNull();
  });

  it('discards a saved record that does not contain a valid order request', async () => {
    await AsyncStorage.setItem(
      'sodalbo.pending-order.v1.customer-1',
      JSON.stringify({ ...attempt, idempotencyKey: 'bad', body: {} }),
    );

    await expect(loadPendingOrderAttempt('customer-1')).resolves.toBeNull();
  });

  it('fingerprints the restaurant and purchased lines, independent of line order', () => {
    const base = attempt.body;
    const reordered = {
      ...base,
      items: [
        { menuItemId: 'item-2', quantity: 1 },
        { menuItemId: 'item-1', quantity: 2 },
      ],
    };
    const reversed = { ...reordered, items: [...reordered.items].reverse() };

    expect(orderCartFingerprint(reordered)).toBe(orderCartFingerprint(reversed));
    expect(orderCartFingerprint(base)).not.toBe(orderCartFingerprint(reordered));
  });

  it('treats a changed restaurant note as a different cart', () => {
    expect(orderCartFingerprint(attempt.body)).not.toBe(
      orderCartFingerprint({ ...attempt.body, customerNote: 'Please call on arrival' }),
    );
  });
});
