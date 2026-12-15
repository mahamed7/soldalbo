import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlaceOrderBody } from './orders';

export interface PendingOrderAttempt {
  userId: string;
  idempotencyKey: string;
  body: PlaceOrderBody;
  cartFingerprint: string;
  createdAt: number;
}

const storageKey = (userId: string) => `sodalbo.pending-order.v1.${userId}`;

function isPlaceOrderBody(value: unknown): value is PlaceOrderBody {
  if (!value || typeof value !== 'object') return false;
  const body = value as Partial<PlaceOrderBody>;
  return (
    typeof body.restaurantId === 'string' &&
    Array.isArray(body.items) &&
    body.items.every(
      (item) =>
        !!item &&
        typeof item.menuItemId === 'string' &&
        Number.isInteger(item.quantity) &&
        (item.specialInstructions === undefined || typeof item.specialInstructions === 'string'),
    ) &&
    (body.fulfillmentType === 'pickup' || body.fulfillmentType === 'delivery') &&
    (body.paymentMethod === 'zaad' || body.paymentMethod === 'edahab' || body.paymentMethod === 'cash') &&
    !!body.contact &&
    typeof body.contact.name === 'string' &&
    typeof body.contact.phone === 'string' &&
    (body.deliveryAddress === undefined || (!!body.deliveryAddress && typeof body.deliveryAddress === 'object')) &&
    (body.customerNote === undefined || typeof body.customerNote === 'string')
  );
}

export async function savePendingOrderAttempt(attempt: PendingOrderAttempt): Promise<void> {
  await AsyncStorage.setItem(storageKey(attempt.userId), JSON.stringify(attempt));
}

export async function loadPendingOrderAttempt(userId: string): Promise<PendingOrderAttempt | null> {
  const raw = await AsyncStorage.getItem(storageKey(userId));
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<PendingOrderAttempt>;
    if (
      value.userId !== userId ||
      typeof value.idempotencyKey !== 'string' ||
      !/^[A-Za-z0-9_-]{8,64}$/.test(value.idempotencyKey) ||
      !isPlaceOrderBody(value.body) ||
      typeof value.cartFingerprint !== 'string' ||
      typeof value.createdAt !== 'number'
    ) {
      await AsyncStorage.removeItem(storageKey(userId));
      return null;
    }
    return value as PendingOrderAttempt;
  } catch {
    await AsyncStorage.removeItem(storageKey(userId));
    return null;
  }
}

export async function clearPendingOrderAttempt(userId: string): Promise<void> {
  await AsyncStorage.removeItem(storageKey(userId));
}

export function orderCartFingerprint(body: PlaceOrderBody): string {
  return JSON.stringify({
    restaurantId: body.restaurantId,
    customerNote: body.customerNote?.trim() ?? '',
    items: [...body.items]
      .map(({ menuItemId, quantity, specialInstructions }) => ({
        menuItemId,
        quantity,
        specialInstructions: specialInstructions ?? '',
      }))
      .sort((a, b) => a.menuItemId.localeCompare(b.menuItemId) || a.specialInstructions.localeCompare(b.specialInstructions)),
  });
}
