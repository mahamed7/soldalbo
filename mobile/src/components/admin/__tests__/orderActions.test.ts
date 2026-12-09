import { describe, expect, it } from '@jest/globals';
import {
  ADMIN_TRANSITIONS,
  getOrderActions,
  isPendingTooLong,
  itemsSummary,
  readyTimeOptions,
} from '../orderActions';
import type { OrderStatus } from '../../../constants/orderStatus';
import type { PaymentMethod, PaymentStatus } from '../../../constants/payment';

function order(
  status: OrderStatus,
  {
    fulfillmentType = 'delivery',
    method = 'zaad',
    payment = 'pending',
  }: { fulfillmentType?: 'pickup' | 'delivery'; method?: PaymentMethod; payment?: PaymentStatus } = {},
) {
  return {
    status,
    fulfillmentType,
    paymentMethod: method,
    paymentStatus: payment,
    payment: { status: payment, method },
  };
}

describe('getOrderActions (admin order state machine)', () => {
  it('pending: Accept and Reject, no cancel', () => {
    const plan = getOrderActions(order('pending'));
    expect(plan.primary?.kind).toBe('accept');
    expect(plan.secondary?.kind).toBe('reject');
    expect(plan.canCancel).toBe(false);
  });

  it('accepted: Start preparing (status preparing) and cancel', () => {
    const plan = getOrderActions(order('accepted'));
    expect(plan.primary).toMatchObject({ kind: 'start_preparing', status: 'preparing' });
    expect(plan.secondary).toBeNull();
    expect(plan.canCancel).toBe(true);
  });

  it('preparing: Ready for pickup for pickup orders', () => {
    const plan = getOrderActions(order('preparing', { fulfillmentType: 'pickup' }));
    expect(plan.primary).toMatchObject({ kind: 'ready_for_pickup', status: 'ready_for_pickup' });
    expect(plan.canCancel).toBe(true);
  });

  it('preparing: Out for delivery for delivery orders', () => {
    const plan = getOrderActions(order('preparing', { fulfillmentType: 'delivery' }));
    expect(plan.primary).toMatchObject({ kind: 'out_for_delivery', status: 'out_for_delivery' });
  });

  it.each(['ready_for_pickup', 'out_for_delivery'] as const)(
    '%s with a confirmed payment: Mark completed is enabled',
    (status) => {
      const plan = getOrderActions(order(status, { payment: 'confirmed' }));
      expect(plan.primary).toMatchObject({ kind: 'complete', status: 'completed' });
      expect(plan.primary?.disabled).toBeFalsy();
      expect(plan.needsCashConfirm).toBe(false);
      expect(plan.canCancel).toBe(false);
    },
  );

  it.each(['pending', 'submitted', 'rejected'] as const)(
    'mobile money %s: Mark completed is disabled with a hint',
    (payment) => {
      const plan = getOrderActions(order('out_for_delivery', { method: 'zaad', payment }));
      expect(plan.primary?.disabled).toBe(true);
      expect(plan.primary?.hint).toBe('Confirm the ZAAD payment first');
    },
  );

  it('eDahab hint names eDahab', () => {
    const plan = getOrderActions(order('ready_for_pickup', { method: 'edahab', payment: 'submitted' }));
    expect(plan.primary?.hint).toBe('Confirm the eDahab payment first');
  });

  it('cash not yet confirmed: enabled, asks "Cash received?"', () => {
    const plan = getOrderActions(order('ready_for_pickup', { method: 'cash', payment: 'pending' }));
    expect(plan.primary?.kind).toBe('complete');
    expect(plan.primary?.disabled).toBeFalsy();
    expect(plan.needsCashConfirm).toBe(true);
  });

  it('cash already confirmed: no cash dialog', () => {
    const plan = getOrderActions(order('ready_for_pickup', { method: 'cash', payment: 'confirmed' }));
    expect(plan.needsCashConfirm).toBe(false);
  });

  it.each(['completed', 'rejected', 'cancelled'] as const)('%s: no actions at all', (status) => {
    const plan = getOrderActions(order(status, { payment: 'confirmed' }));
    expect(plan).toEqual({ primary: null, secondary: null, canCancel: false, needsCashConfirm: false });
  });

  it('only ever offers statuses the server allows', () => {
    const statuses = Object.keys(ADMIN_TRANSITIONS) as OrderStatus[];
    for (const status of statuses) {
      for (const fulfillmentType of ['pickup', 'delivery'] as const) {
        const plan = getOrderActions(order(status, { fulfillmentType, payment: 'confirmed' }));
        const allowed = ADMIN_TRANSITIONS[status];
        const offered = [
          plan.primary?.kind === 'accept' ? 'accepted' : plan.primary?.status,
          plan.secondary?.kind === 'reject' ? 'rejected' : plan.secondary?.status,
          plan.canCancel ? 'cancelled' : undefined,
        ].filter(Boolean);
        for (const s of offered) expect(allowed).toContain(s);
      }
    }
  });
});

describe('helpers', () => {
  it('readyTimeOptions adds the usual prep time once, sorted', () => {
    expect(readyTimeOptions(25)).toEqual([15, 20, 25, 30, 45, 60]);
    expect(readyTimeOptions(20)).toEqual([15, 20, 30, 45, 60]);
    expect(readyTimeOptions(undefined)).toEqual([15, 20, 30, 45, 60]);
    expect(readyTimeOptions(500)).toEqual([15, 20, 30, 45, 60]);
  });

  it('isPendingTooLong after 10 minutes, pending only', () => {
    const now = Date.parse('2026-12-08T10:00:00Z');
    expect(isPendingTooLong({ status: 'pending', createdAt: '2026-12-08T09:51:00Z' }, now)).toBe(false);
    expect(isPendingTooLong({ status: 'pending', createdAt: '2026-12-08T09:50:00Z' }, now)).toBe(true);
    expect(isPendingTooLong({ status: 'accepted', createdAt: '2026-12-08T09:00:00Z' }, now)).toBe(false);
  });

  it('itemsSummary', () => {
    expect(
      itemsSummary([
        { quantity: 2, name: 'Bariis iskukaris' },
        { quantity: 1, name: 'Fresh mango juice' },
      ]),
    ).toBe('2× Bariis iskukaris, 1× Fresh mango juice');
  });
});
