import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CART_STORAGE_KEY,
  CartProvider,
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  parseStoredCart,
  useCart,
  type AddItemInput,
} from '../CartContext';
import { AuthContext } from '../AuthContext';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// The real AuthContext module pulls in the API client and secure storage; the cart only needs the
// context object, so tests provide their own signed-in user (or none).
jest.mock('../AuthContext', () => {
  const { createContext } = require('react');
  return { AuthContext: createContext(null) };
});

const BARWAAQO = { id: 'r1', name: 'Barwaaqo Kitchen' };
const NAASA = { id: 'r2', name: 'Naasa Hablood Grill' };

const bariis: AddItemInput = {
  restaurant: BARWAAQO,
  item: { id: 'm1', name: 'Bariis iskukaris', priceCents: 500 },
  quantity: 2,
  specialInstructions: 'Extra banana',
};
const juice: AddItemInput = {
  restaurant: BARWAAQO,
  item: { id: 'm2', name: 'Fresh mango juice', priceCents: 150 },
};
const suqaar: AddItemInput = {
  restaurant: NAASA,
  item: { id: 'm9', name: 'Suqaar with sabaayad', priceCents: 300 },
};

function withUser(userId: string | null) {
  return function Wrapper({ children }: { children: ReactNode }) {
    const value = userId ? ({ user: { id: userId } } as never) : null;
    return (
      <AuthContext.Provider value={value}>
        <CartProvider>{children}</CartProvider>
      </AuthContext.Provider>
    );
  };
}

async function renderCart(userId: string | null = null) {
  const hook = await renderHook(() => useCart(), { wrapper: withUser(userId) });
  await waitFor(() => expect(hook.result.current.hydrated).toBe(true));
  return hook;
}

async function stored() {
  const raw = await AsyncStorage.getItem(CART_STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('CartContext', () => {
  it('starts empty', async () => {
    const { result } = await renderCart();
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.baskets).toEqual([]);
    expect(result.current.itemCount).toBe(0);
    expect(result.current.subtotalCents).toBe(0);
  });

  it('adds items and keeps totals in integer cents', async () => {
    const { result } = await renderCart();
    await act(async () => {
      expect(result.current.addItem(bariis).status).toBe('added');
      expect(result.current.addItem(juice).status).toBe('added');
    });
    expect(result.current.baskets[0].restaurant).toEqual(BARWAAQO);
    expect(result.current.baskets[0].lines).toHaveLength(2);
    expect(result.current.itemCount).toBe(3);
    expect(result.current.subtotalCents).toBe(1150);
  });

  it('merges the same item + instructions, but keeps different instructions apart', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(bariis);
      result.current.addItem({ ...bariis, quantity: 1, specialInstructions: ' extra banana ' });
      result.current.addItem({ ...bariis, quantity: 1, specialInstructions: 'No chilli' });
    });
    expect(result.current.baskets[0].lines).toHaveLength(2);
    expect(result.current.baskets[0].lines[0].quantity).toBe(3);
    expect(result.current.baskets[0].lines[1].specialInstructions).toBe('No chilli');
  });

  it('keeps dishes from several restaurants side by side', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(bariis);
      result.current.setNote('r1', 'Call when outside');
      expect(result.current.addItem(suqaar).status).toBe('added');
      result.current.addItem(juice);
      result.current.setNote('r2', 'No chilli');
    });
    expect(result.current.baskets).toMatchObject([
      { restaurant: BARWAAQO, note: 'Call when outside', itemCount: 3, subtotalCents: 1150 },
      { restaurant: NAASA, note: 'No chilli', itemCount: 1, subtotalCents: 300 },
    ]);
    expect(result.current.itemCount).toBe(4);
    expect(result.current.subtotalCents).toBe(1450);
  });

  it('keeps the other restaurants when one order is placed', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(bariis);
      result.current.addItem(suqaar);
    });
    await act(async () =>
      result.current.removeOrdered('r1', [{ menuItemId: 'm1', quantity: 2, specialInstructions: 'Extra banana' }]),
    );
    expect(result.current.baskets.map((b) => b.restaurant.id)).toEqual(['r2']);
    await waitFor(async () => expect((await stored())?.baskets).toHaveLength(1));
  });

  it('undoes removing the last dish of a restaurant, with its note and place', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(juice);
      result.current.addItem(suqaar);
      result.current.setNote('r1', 'Blue gate');
    });
    let removed: ReturnType<typeof result.current.removeLine> = null;
    await act(async () => {
      removed = result.current.removeLine(result.current.baskets[0].lines[0].key);
    });
    expect(result.current.baskets.map((b) => b.restaurant.id)).toEqual(['r2']);
    await act(async () => result.current.restoreLine(removed!));
    expect(result.current.baskets).toMatchObject([
      { restaurant: BARWAAQO, note: 'Blue gate', lines: [{ menuItemId: 'm2' }] },
      { restaurant: NAASA },
    ]);
  });

  it('caps a line at 50 and reports when the limit is hit', async () => {
    const { result } = await renderCart();
    let outcome: ReturnType<typeof result.current.addItem> | undefined;
    await act(async () => {
      result.current.addItem({ ...juice, quantity: 30 });
      outcome = result.current.addItem({ ...juice, quantity: 30 });
    });
    expect(outcome).toMatchObject({ status: 'added', clamped: true });
    expect(result.current.baskets[0].lines[0].quantity).toBe(MAX_LINE_QUANTITY);

    await act(async () => {
      outcome = result.current.addItem(juice);
    });
    expect(outcome?.status).toBe('max_quantity');
    expect(result.current.baskets[0].lines[0].quantity).toBe(MAX_LINE_QUANTITY);
  });

  it('clamps setQuantity to 1–50', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(juice);
    });
    const key = result.current.baskets[0].lines[0].key;
    await act(async () => result.current.setQuantity(key, 0));
    expect(result.current.baskets[0].lines[0].quantity).toBe(1);
    await act(async () => result.current.setQuantity(key, 99));
    expect(result.current.baskets[0].lines[0].quantity).toBe(50);
  });

  it('allows at most 30 lines per restaurant', async () => {
    const { result } = await renderCart();
    await act(async () => {
      for (let i = 0; i < MAX_CART_LINES; i += 1) {
        result.current.addItem({ restaurant: BARWAAQO, item: { id: `item-${i}`, name: `Dish ${i}`, priceCents: 100 } });
      }
    });
    expect(result.current.baskets[0].lines).toHaveLength(MAX_CART_LINES);
    let outcome: ReturnType<typeof result.current.addItem> | undefined;
    await act(async () => {
      outcome = result.current.addItem(juice);
    });
    expect(outcome?.status).toBe('max_lines');
    expect(result.current.baskets[0].lines).toHaveLength(MAX_CART_LINES);
  });

  it('removes a line and can undo it', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(bariis);
      result.current.addItem(juice);
    });
    let removed: ReturnType<typeof result.current.removeLine> = null;
    await act(async () => {
      removed = result.current.removeLine(result.current.baskets[0].lines[0].key);
    });
    expect(result.current.baskets[0].lines.map((l) => l.menuItemId)).toEqual(['m2']);
    await act(async () => result.current.restoreLine(removed!));
    expect(result.current.baskets[0].lines.map((l) => l.menuItemId)).toEqual(['m1', 'm2']);
  });

  it('forgets the restaurant when the last line is removed', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(juice);
    });
    await act(async () => {
      result.current.removeLine(result.current.baskets[0].lines[0].key);
    });
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.baskets).toEqual([]);
  });

  it('marks lines the server called unavailable', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(bariis);
      result.current.addItem(juice);
      result.current.markUnavailable(['m2', 'not-in-cart']);
    });
    expect(result.current.baskets[0].hasUnavailable).toBe(true);
    expect(result.current.baskets[0].lines.find((l) => l.menuItemId === 'm2')?.unavailable).toBe(true);
    expect(result.current.baskets[0].lines.find((l) => l.menuItemId === 'm1')?.unavailable).toBeUndefined();
  });

  it('persists to AsyncStorage and restores on the next start', async () => {
    const first = await renderCart();
    await act(async () => {
      first.result.current.addItem(bariis);
      first.result.current.setNote('r1', 'Blue gate');
    });
    await waitFor(async () => expect((await stored())?.baskets).toHaveLength(1));
    expect(await stored()).toMatchObject({
      baskets: [
        {
          restaurant: BARWAAQO,
          note: 'Blue gate',
          lines: [{ menuItemId: 'm1', quantity: 2, unitPriceCents: 500, specialInstructions: 'Extra banana' }],
        },
      ],
    });
    await first.unmount();

    const second = await renderCart();
    expect(second.result.current.baskets[0].restaurant).toEqual(BARWAAQO);
    expect(second.result.current.baskets[0].lines).toHaveLength(1);
    expect(second.result.current.subtotalCents).toBe(1000);
    expect(second.result.current.baskets[0].note).toBe('Blue gate');
  });

  it('orders only the ticked dishes and keeps the rest', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(bariis);
      result.current.addItem(juice);
    });
    const [bariisLine, juiceLine] = result.current.baskets[0].lines;
    await act(async () => result.current.setSelected(juiceLine.key, false));
    expect(result.current.baskets[0]).toMatchObject({ selectedCount: 2, selectedCents: 1000, itemCount: 3 });
    expect(result.current.baskets[0].selected.map((l) => l.key)).toEqual([bariisLine.key]);

    await act(async () =>
      result.current.removeOrdered('r1', [{ menuItemId: 'm1', quantity: 2, specialInstructions: 'Extra banana' }]),
    );
    expect(result.current.baskets[0]).toMatchObject({ itemCount: 1, selectedCount: 1, note: '' });
    expect(result.current.baskets[0].lines[0].name).toBe('Fresh mango juice');
  });

  it('keeps what was added after the order was sent', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem({ ...juice, quantity: 3 });
    });
    await act(async () => result.current.removeOrdered('r1', [{ menuItemId: 'm2', quantity: 2 }]));
    expect(result.current.itemCount).toBe(1);
  });

  it('removes a basket when all of it was ordered, and the stored copy', async () => {
    const { result } = await renderCart();
    await act(async () => {
      result.current.addItem(bariis);
    });
    await waitFor(async () => expect((await stored())?.baskets).toHaveLength(1));
    await act(async () =>
      result.current.removeOrdered('r1', [{ menuItemId: 'm1', quantity: 2, specialInstructions: 'Extra banana' }]),
    );
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.baskets).toEqual([]);
    await waitFor(async () => expect((await stored())?.baskets ?? []).toHaveLength(0));
  });

  it('reads a cart saved by an older version, and drops one that belongs to another customer', async () => {
    await AsyncStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        ownerId: 'amina',
        restaurant: BARWAAQO,
        note: '',
        lines: [{ menuItemId: 'm2', name: 'Fresh mango juice', imageUrl: '', unitPriceCents: 150, quantity: 1, specialInstructions: '' }],
      }),
    );
    const mine = await renderCart('amina');
    expect(mine.result.current.baskets[0].lines).toHaveLength(1);
    await mine.unmount();

    const other = await renderCart('hodan');
    await waitFor(() => expect(other.result.current.isEmpty).toBe(true));
  });

  it('ignores malformed stored data', () => {
    expect(parseStoredCart('not json').baskets).toEqual([]);
    expect(parseStoredCart(JSON.stringify({ restaurant: null, lines: [{ foo: 1 }] })).baskets).toEqual([]);
    const parsed = parseStoredCart(
      JSON.stringify({
        restaurant: BARWAAQO,
        lines: [
          { menuItemId: 'm1', name: 'Bariis', unitPriceCents: 500, quantity: 999 },
          { menuItemId: 'm2', name: 'Bad price', unitPriceCents: 1.5, quantity: 1 },
        ],
      }),
    );
    expect(parsed.baskets[0].lines).toHaveLength(1);
    expect(parsed.baskets[0].lines[0].quantity).toBe(MAX_LINE_QUANTITY);
  });
});
