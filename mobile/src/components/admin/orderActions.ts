/**
 * Which actions an admin may take on an order (SYSTEM_ARCHITECTURE §4, mirrors
 * server/src/services/orderStateMachine.js for the admin role). Pure functions, unit tested.
 *
 *   pending            → Accept (ready-time sheet) · Reject (reason)
 *   accepted           → Start preparing                         · Cancel (reason)
 *   preparing          → Ready for pickup | Out for delivery      · Cancel (reason)
 *   ready / out        → Mark completed (needs a confirmed payment; cash asks "Cash received?")
 *   completed/rejected/cancelled → nothing
 */
import type { AdminStatusChange } from '../../api/adminOrders';
import type { OrderStatus } from '../../constants/orderStatus';
import { PAYMENT_METHOD_LABEL } from '../../constants/payment';
import type { Order } from '../../types/api';

/** Admin's next statuses per status (the server's TRANSITIONS table, admin role only). */
export const ADMIN_TRANSITIONS: Record<OrderStatus, readonly (OrderStatus)[]> = {
  pending: ['accepted', 'rejected'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready_for_pickup', 'out_for_delivery', 'cancelled'],
  ready_for_pickup: ['completed'],
  out_for_delivery: ['completed'],
  completed: [],
  rejected: [],
  cancelled: [],
};

export type OrderActionKind =
  | 'accept'
  | 'reject'
  | 'start_preparing'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'complete';

export interface OrderAction {
  kind: OrderActionKind;
  label: string;
  /** Status sent to PATCH /status (not for accept/reject, which have their own endpoints). */
  status?: AdminStatusChange;
  disabled?: boolean;
  /** Shown under a disabled button, e.g. "Confirm the ZAAD payment first". */
  hint?: string;
}

export interface OrderActionPlan {
  /** Main button of the sticky bar (Accept, Start preparing, …). */
  primary: OrderAction | null;
  /** Second button beside it (Reject for pending orders). */
  secondary: OrderAction | null;
  /** "Cancel order" (reason required) is offered. */
  canCancel: boolean;
  /** Completing asks "Cash received?" and sends confirmCashReceived: true. */
  needsCashConfirm: boolean;
}

type OrderLike = Pick<Order, 'status' | 'fulfillmentType' | 'paymentMethod' | 'paymentStatus'> & {
  payment?: Pick<Order['payment'], 'status' | 'method'>;
};

export const NO_ACTIONS: OrderActionPlan = {
  primary: null,
  secondary: null,
  canCancel: false,
  needsCashConfirm: false,
};

/** Payment status, preferring the populated payment over the order's copy. */
export function paymentStatusOf(order: OrderLike) {
  return order.payment?.status ?? order.paymentStatus;
}

export function getOrderActions(order: OrderLike): OrderActionPlan {
  const method = order.payment?.method ?? order.paymentMethod;
  const paid = paymentStatusOf(order) === 'confirmed';

  switch (order.status) {
    case 'pending':
      return {
        ...NO_ACTIONS,
        primary: { kind: 'accept', label: 'Accept' },
        secondary: { kind: 'reject', label: 'Reject' },
      };
    case 'accepted':
      return {
        ...NO_ACTIONS,
        primary: { kind: 'start_preparing', label: 'Start preparing', status: 'preparing' },
        canCancel: true,
      };
    case 'preparing':
      return {
        ...NO_ACTIONS,
        primary:
          order.fulfillmentType === 'pickup'
            ? { kind: 'ready_for_pickup', label: 'Ready for pickup', status: 'ready_for_pickup' }
            : { kind: 'out_for_delivery', label: 'Out for delivery', status: 'out_for_delivery' },
        canCancel: true,
      };
    case 'ready_for_pickup':
    case 'out_for_delivery': {
      const complete: OrderAction = { kind: 'complete', label: 'Mark completed', status: 'completed' };
      if (paid) return { ...NO_ACTIONS, primary: complete };
      // Cash is confirmed when it is handed over: completing asks "Cash received?".
      if (method === 'cash' && paymentStatusOf(order) === 'pending') {
        return { ...NO_ACTIONS, primary: complete, needsCashConfirm: true };
      }
      return {
        ...NO_ACTIONS,
        primary: {
          ...complete,
          disabled: true,
          hint: `Confirm the ${PAYMENT_METHOD_LABEL[method]} payment first`,
        },
      };
    }
    default:
      return NO_ACTIONS;
  }
}

/** Order is new and waiting longer than this → the card's time turns warning. */
export const PENDING_WARN_MINUTES = 10;

export function isPendingTooLong(order: Pick<Order, 'status' | 'createdAt'>, now = Date.now()) {
  return (
    order.status === 'pending' &&
    now - new Date(order.createdAt).getTime() >= PENDING_WARN_MINUTES * 60_000
  );
}

/** "2× Bariis iskukaris, 1× Fresh mango juice" */
export function itemsSummary(items: Pick<Order['items'][number], 'quantity' | 'name'>[]) {
  return items.map((i) => `${i.quantity}× ${i.name}`).join(', ');
}

/** Ready-time choices (minutes) for the accept sheet; the restaurant's usual time is added. */
export const READY_TIME_OPTIONS = [15, 20, 30, 45, 60] as const;

export function readyTimeOptions(defaultMinutes?: number): number[] {
  const list: number[] = [...READY_TIME_OPTIONS];
  if (defaultMinutes && defaultMinutes >= 5 && defaultMinutes <= 180 && !list.includes(defaultMinutes)) {
    list.push(defaultMinutes);
  }
  return list.sort((a, b) => a - b);
}
