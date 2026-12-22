// Pure display helpers for the customer portal (no React). Tested in __tests__/display.test.ts.
import { AppError } from '../../api/client';
import {
  ORDER_STATUS_META,
  type FulfillmentType,
  type OrderStatus,
} from '../../constants/orderStatus';
import type { OpeningHour, Restaurant, RestaurantSummary } from '../../types/api';

// Africa/Mogadishu (formatDate TIME_ZONE) is UTC+3 all year, no daylight saving. A fixed offset
// avoids depending on Intl time-zone data for opening-hours maths.
const ZONE_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Day of week (0 = Sunday) and minutes since midnight in the restaurant time zone. */
export function zonedNow(date = new Date()) {
  const local = new Date(date.getTime() + ZONE_OFFSET_MS);
  return { day: local.getUTCDay(), minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** "Good morning / afternoon / evening" in Somaliland time. */
export function greeting(date = new Date()): string {
  const hour = Math.floor(zonedNow(date).minutes / 60);
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** "-20 %" when the item has a higher compare-at price, else null. Integer maths only. */
export function discountLabel(priceCents: number, compareAtCents?: number): string | null {
  if (!compareAtCents || compareAtCents <= priceCents) return null;
  const pct = Math.round(((compareAtCents - priceCents) * 100) / compareAtCents);
  return pct > 0 ? `-${pct} %` : null;
}

/**
 * Today's status line for a restaurant (C7): "Open · closes 22:30", "Closed now — opens 07:00",
 * "Closed now — opens tomorrow 07:00", "Not taking orders right now".
 * `isOpenNow` comes from the server and always wins; hours only add the time.
 */
export function hoursText(
  r: Pick<Restaurant, 'isOpenNow' | 'openingHours'> & { isAcceptingOrders?: boolean },
  date = new Date(),
): string {
  const hours: OpeningHour[] = r.openingHours ?? [];
  const { day, minutes } = zonedNow(date);
  const find = (d: number) => hours.find((h) => h.day === d);

  if (r.isOpenNow) {
    const today = find(day);
    if (today && !today.closed) {
      const open = toMinutes(today.open);
      const close = toMinutes(today.close);
      if (open === close) return 'Open 24 hours';
      if (minutes >= open) return `Open · closes ${today.close}`;
    }
    const yesterday = find((day + 6) % 7);
    if (yesterday && !yesterday.closed && toMinutes(yesterday.close) < toMinutes(yesterday.open)) {
      return `Open · closes ${yesterday.close}`;
    }
    return 'Open now';
  }

  if (r.isAcceptingOrders === false) return 'Closed now — not taking orders';

  for (let i = 0; i < 7; i += 1) {
    const d = (day + i) % 7;
    const h = find(d);
    if (!h || h.closed) continue;
    if (i === 0 && minutes >= toMinutes(h.open)) continue;
    if (i === 0) return `Closed now — opens ${h.open}`;
    if (i === 1) return `Closed now — opens tomorrow ${h.open}`;
    return `Closed now — opens ${DAY_NAMES[d]} ${h.open}`;
  }
  return 'Closed now';
}

/** "20–30 min" from the average prep time. */
export const prepRange = (avg?: number) => {
  const base = avg && avg > 0 ? avg : 20;
  return `${base}–${base + 10} min`;
};

export function fulfillmentText(r: Pick<RestaurantSummary, 'pickupEnabled' | 'deliveryEnabled'>): string {
  if (r.pickupEnabled && r.deliveryEnabled) return 'Pickup & delivery';
  if (r.pickupEnabled) return 'Pickup only';
  if (r.deliveryEnabled) return 'Delivery only';
  return 'Not taking orders';
}

/** Customer wording for order statuses (UI_UX_GUIDE §6): pending reads "Waiting for restaurant". */
const CUSTOMER_STATUS_LABEL: Partial<Record<OrderStatus, string>> = {
  pending: 'Waiting for restaurant',
};

export const customerStatusLabel = (status: OrderStatus) =>
  CUSTOMER_STATUS_LABEL[status] ?? ORDER_STATUS_META[status].label;

/** Big title on the tracking screen. */
export function statusHeadline(status: OrderStatus, fulfillment: FulfillmentType): string {
  switch (status) {
    case 'pending':
      return 'Waiting for the restaurant';
    case 'accepted':
      return 'Order accepted';
    case 'preparing':
      return 'Preparing your order';
    case 'ready_for_pickup':
      return 'Ready for pickup';
    case 'out_for_delivery':
      return 'On its way to you';
    case 'completed':
      return fulfillment === 'delivery' ? 'Delivered' : 'Picked up — enjoy!';
    case 'rejected':
      return 'Order rejected';
    case 'cancelled':
      return 'Order cancelled';
    default:
      return '';
  }
}

/** Timeline steps shown to the customer (UI_UX_GUIDE §6). */
export function timelineStatuses(fulfillment: FulfillmentType): OrderStatus[] {
  return [
    'pending',
    'accepted',
    'preparing',
    fulfillment === 'delivery' ? 'out_for_delivery' : 'ready_for_pickup',
    'completed',
  ];
}

export const TIMELINE_TITLE: Record<OrderStatus, string> = {
  pending: 'Placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready_for_pickup: 'Ready for pickup',
  out_for_delivery: 'Out for delivery',
  completed: 'Completed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

/** 0–1 for the progress bar on active OrderCards. */
export function orderProgress(status: OrderStatus, fulfillment: FulfillmentType): number {
  const steps = timelineStatuses(fulfillment);
  // A delivery order may pass through ready_for_pickup on the admin side; count it as step 3.
  const index = status === 'ready_for_pickup' || status === 'out_for_delivery' ? 3 : steps.indexOf(status);
  if (index < 0) return 0;
  return (index + 1) / steps.length;
}

export const isNetworkError = (error: unknown) =>
  error instanceof AppError && (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT');

export const isNotFound = (error: unknown) => error instanceof AppError && error.status === 404;

export const errorMessage = (error: unknown, fallback = 'Something went wrong. Please try again.') =>
  error instanceof AppError && error.message ? error.message : fallback;

export const pluralize = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
