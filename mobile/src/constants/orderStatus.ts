import type { ColorName } from '../theme';

// Mirrors server/src/constants (DATABASE_SCHEMA.md §2).
export const ORDER_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  PREPARING: 'preparing',
  READY_FOR_PICKUP: 'ready_for_pickup',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
];

export const FINAL_ORDER_STATUSES: OrderStatus[] = ['completed', 'rejected', 'cancelled'];

export const isFinalStatus = (s: OrderStatus) => FINAL_ORDER_STATUSES.includes(s);

// StatusBadge labels and colours (UI_UX_GUIDE §2).
export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; color: ColorName; soft: ColorName }
> = {
  pending: { label: 'Pending', color: 'warningText', soft: 'warningSoft' },
  accepted: { label: 'Accepted', color: 'infoText', soft: 'infoSoft' },
  preparing: { label: 'Preparing', color: 'primaryText', soft: 'primarySoft' },
  ready_for_pickup: { label: 'Ready for pickup', color: 'violetText', soft: 'violetSoft' },
  out_for_delivery: { label: 'Out for delivery', color: 'violetText', soft: 'violetSoft' },
  completed: { label: 'Completed', color: 'successText', soft: 'successSoft' },
  rejected: { label: 'Rejected', color: 'errorText', soft: 'errorSoft' },
  cancelled: { label: 'Cancelled', color: 'errorText', soft: 'errorSoft' },
};

export const FULFILLMENT_TYPES = { PICKUP: 'pickup', DELIVERY: 'delivery' } as const;
export type FulfillmentType = (typeof FULFILLMENT_TYPES)[keyof typeof FULFILLMENT_TYPES];

// Polling intervals in ms (SYSTEM_ARCHITECTURE §6).
export const POLL = {
  customerTracking: 15_000,
  customerOrders: 30_000,
  adminOrders: 20_000,
  adminDashboard: 60_000,
} as const;
