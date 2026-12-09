// Pure rules behind the payment, menu and settings screens.
import { describe, expect, it, jest } from '@jest/globals';
import { groupMenu } from '../menuFilters';
import { menuItemSchema, toMenuItemBody } from '../MenuItemForm';
import { MANUAL_CHECK_NOTE, paymentActions } from '../paymentRules';
import { paymentMethodsSchema } from '../RestaurantSections';
import type { MenuItem } from '../../../types/api';

jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

describe('paymentActions', () => {
  it('submitted reference: confirm/reject', () => {
    expect(paymentActions({ method: 'zaad', status: 'submitted', order: { status: 'pending' } })).toEqual({
      canReview: true,
      canConfirmCash: false,
      canRefund: false,
    });
  });

  it('cash: confirm only when ready or out for delivery', () => {
    expect(paymentActions({ method: 'cash', status: 'pending', order: { status: 'preparing' } }).canConfirmCash).toBe(false);
    expect(paymentActions({ method: 'cash', status: 'pending', order: { status: 'out_for_delivery' } }).canConfirmCash).toBe(true);
  });

  it('refund only for a confirmed payment on a rejected/cancelled order', () => {
    expect(paymentActions({ method: 'zaad', status: 'confirmed', order: { status: 'cancelled' } }).canRefund).toBe(true);
    expect(paymentActions({ method: 'zaad', status: 'confirmed', order: { status: 'completed' } }).canRefund).toBe(false);
    expect(paymentActions({ method: 'zaad', status: 'submitted', order: { status: 'cancelled' } }).canRefund).toBe(false);
  });

  it('keeps the required manual-check wording', () => {
    expect(MANUAL_CHECK_NOTE).toBe('Confirming is a manual check. The app does not verify payments automatically.');
  });
});

describe('menu item form', () => {
  const base = {
    imageUrl: '',
    name: 'Bariis',
    description: '',
    price: '5',
    compareAt: '',
    categoryId: 'c1',
    isAvailable: true,
  };

  it('turns dollars into integer cents', () => {
    expect(toMenuItemBody({ ...base, price: '12.5', compareAt: '15' }, false)).toMatchObject({
      priceCents: 1250,
      compareAtPriceCents: 1500,
    });
  });

  it('editing with an empty original price sends null (removes the offer); creating leaves it out', () => {
    expect(toMenuItemBody(base, true).compareAtPriceCents).toBeNull();
    expect('compareAtPriceCents' in toMenuItemBody(base, false)).toBe(false);
  });

  it('rejects an original price that is not higher', () => {
    const r = menuItemSchema.safeParse({ ...base, price: '5', compareAt: '5' });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(['compareAt']);
  });

  it('rejects a bad or too small price', () => {
    expect(menuItemSchema.safeParse({ ...base, price: 'abc' }).success).toBe(false);
    expect(menuItemSchema.safeParse({ ...base, price: '0.05' }).success).toBe(false);
  });
});

describe('payment methods form', () => {
  const ok = { zaadEnabled: true, zaadNumber: '123456', edahabEnabled: false, edahabNumber: '', cashEnabled: false };

  it('needs at least one method on', () => {
    const r = paymentMethodsSchema.safeParse({ ...ok, zaadEnabled: false });
    expect(r.success).toBe(false);
  });

  it('an enabled wallet needs its public merchant number', () => {
    const r = paymentMethodsSchema.safeParse({ ...ok, zaadNumber: '' });
    expect(r.error?.issues[0].path).toEqual(['zaadNumber']);
  });

  it('accepts a valid setup', () => {
    expect(paymentMethodsSchema.safeParse(ok).success).toBe(true);
  });
});

describe('groupMenu', () => {
  const item = (id: string, categoryId: string, isAvailable = true, name = id): MenuItem => ({
    id,
    restaurant: 'r1',
    categoryId,
    name,
    description: '',
    priceCents: 100,
    imageUrl: '',
    isAvailable,
  });
  const cats = [
    { id: 'b', name: 'Drinks', sortOrder: 1, itemCount: 1 },
    { id: 'a', name: 'Mains', sortOrder: 0, itemCount: 2 },
  ];
  const items = [item('1', 'a', true, 'Bariis'), item('2', 'a', false, 'Suqaar'), item('3', 'b'), item('4', 'gone')];

  it('groups by category in sortOrder, orphans under Other, empty groups hidden', () => {
    const s = groupMenu(items, cats, { search: '', availability: 'all' });
    expect(s.map((x) => x.title)).toEqual(['Mains', 'Drinks', 'Other']);
  });

  it('filters by availability, search and category', () => {
    expect(groupMenu(items, cats, { search: '', availability: 'unavailable' })[0].data.map((m) => m.id)).toEqual(['2']);
    expect(groupMenu(items, cats, { search: 'bar', availability: 'all' })[0].data.map((m) => m.id)).toEqual(['1']);
    expect(groupMenu(items, cats, { categoryId: 'b', search: '', availability: 'all' }).map((s) => s.key)).toEqual(['b']);
  });
});
