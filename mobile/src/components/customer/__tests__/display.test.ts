import { describe, expect, it } from '@jest/globals';
import type { OpeningHour } from '../../../types/api';
import { discountLabel } from '../FoodCard';
import { buildTimeline } from '../OrderTimeline';
import { greeting, hoursText, orderProgress, prepRange, zonedNow } from '../display';

// Borama is UTC+3. 2026-12-08 is a Tuesday (day 2).
const at = (utc: string) => new Date(`2026-12-08T${utc}:00Z`);
const EVERY_DAY: OpeningHour[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  day,
  open: '07:00',
  close: '22:30',
  closed: false,
}));

describe('zonedNow / greeting', () => {
  it('uses Somaliland time', () => {
    expect(zonedNow(at('06:00'))).toEqual({ day: 2, minutes: 9 * 60 });
    expect(greeting(at('06:00'))).toBe('Good morning');
    expect(greeting(at('11:00'))).toBe('Good afternoon');
    expect(greeting(at('16:00'))).toBe('Good evening');
  });
});

describe('hoursText', () => {
  it('shows the closing time when open', () => {
    expect(hoursText({ isOpenNow: true, openingHours: EVERY_DAY }, at('10:00'))).toBe('Open · closes 22:30');
  });

  it('shows the next opening when closed', () => {
    // 05:00 local, before opening.
    expect(hoursText({ isOpenNow: false, openingHours: EVERY_DAY }, at('02:00'))).toBe('Closed now — opens 07:00');
    // 23:00 local, after closing.
    expect(hoursText({ isOpenNow: false, openingHours: EVERY_DAY }, at('20:00'))).toBe(
      'Closed now — opens tomorrow 07:00',
    );
  });

  it('says so when the restaurant paused orders', () => {
    expect(
      hoursText({ isOpenNow: false, isAcceptingOrders: false, openingHours: EVERY_DAY }, at('10:00')),
    ).toBe('Closed now — not taking orders');
  });

  it('handles hours that run past midnight', () => {
    const late: OpeningHour[] = EVERY_DAY.map((h) => ({ ...h, open: '18:00', close: '02:00' }));
    // 01:00 local on Wednesday belongs to Tuesday's opening.
    expect(hoursText({ isOpenNow: true, openingHours: late }, at('22:00'))).toBe('Open · closes 02:00');
  });
});

describe('small formatters', () => {
  it('prepRange', () => {
    expect(prepRange(20)).toBe('20–30 min');
    expect(prepRange(undefined)).toBe('20–30 min');
  });

  it('discountLabel uses integer maths', () => {
    expect(discountLabel(300, 350)).toBe('-14 %');
    expect(discountLabel(800, 1000)).toBe('-20 %');
    expect(discountLabel(500, undefined)).toBeNull();
    expect(discountLabel(500, 500)).toBeNull();
  });

  it('orderProgress', () => {
    expect(orderProgress('pending', 'pickup')).toBeCloseTo(0.2);
    expect(orderProgress('out_for_delivery', 'delivery')).toBeCloseTo(0.8);
    expect(orderProgress('completed', 'delivery')).toBe(1);
  });
});

describe('buildTimeline', () => {
  const base = {
    fulfillmentType: 'delivery' as const,
    createdAt: '2026-12-08T10:24:00Z',
    statusHistory: [
      { status: 'pending' as const, at: '2026-12-08T10:24:00Z', byRole: 'customer' },
      { status: 'accepted' as const, at: '2026-12-08T10:26:00Z', byRole: 'admin', note: 'Ready in about 30 min' },
      { status: 'preparing' as const, at: '2026-12-08T10:31:00Z', byRole: 'admin' },
    ],
  };

  it('marks done, current and upcoming steps', () => {
    const steps = buildTimeline({ ...base, status: 'preparing' });
    expect(steps.map((s) => [s.title, s.state])).toEqual([
      ['Placed', 'done'],
      ['Accepted', 'done'],
      ['Preparing', 'current'],
      ['Out for delivery', 'upcoming'],
      ['Completed', 'upcoming'],
    ]);
    expect(steps[1].subtitle).toContain('Ready in about 30 min');
    expect(steps[3].subtitle).toBe('Waiting');
  });

  it('stops with a failed step and the reason', () => {
    const steps = buildTimeline({
      ...base,
      status: 'rejected',
      rejectionReason: 'Out of rice today',
      statusHistory: [
        base.statusHistory[0],
        { status: 'rejected' as const, at: '2026-12-08T10:25:00Z', byRole: 'admin' },
      ],
    });
    expect(steps.map((s) => [s.title, s.state])).toEqual([
      ['Placed', 'done'],
      ['Rejected', 'failed'],
    ]);
    expect(steps[1].subtitle).toContain('Out of rice today');
  });

  it('marks every step done when completed', () => {
    const steps = buildTimeline({ ...base, status: 'completed' });
    expect(steps.every((s) => s.state === 'done')).toBe(true);
  });
});
