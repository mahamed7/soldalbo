/**
 * CartContext (S1-03) — the customer's cart, persisted in AsyncStorage.
 *
 * Rules (PROJECT_MASTER / UI_UX_GUIDE C8–C9):
 * - The cart holds one basket per restaurant, so dishes from several restaurants stay side by side.
 *   Each basket is checked out as its own order: every restaurant has its own minimum, delivery
 *   fee, payment methods and kitchen.
 * - Quantity 1–50 per line, at most 30 lines per basket (same limits as
 *   server/src/validators/order.schemas.js).
 * - The same item with the same instructions is one line; different instructions make a new line.
 * - Prices here are display-only: the server reprices every order.
 * - The cart belongs to the signed-in customer: when another customer signs in on the device,
 *   the stored cart is dropped.
 * - The customer ticks what to order now. `removeOrdered` takes out only the dishes that were
 *   ordered; everything else stays in the cart.
 *
 * Use it with `useCart()`.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from './AuthContext';

export const CART_STORAGE_KEY = 'sodalbo.cart.v1';
export const MAX_LINE_QUANTITY = 50;
export const MAX_CART_LINES = 30;
export const MAX_INSTRUCTIONS_LENGTH = 200;
export const MAX_NOTE_LENGTH = 200;

export interface CartRestaurant {
  id: string;
  name: string;
  logoUrl?: string;
}

export interface CartLine {
  /** menuItemId + instructions: identifies the line. */
  key: string;
  menuItemId: string;
  name: string;
  imageUrl: string;
  /** Display only; the server reprices. */
  unitPriceCents: number;
  quantity: number;
  specialInstructions: string;
  /** Set when the server said the item is no longer available (ITEM_UNAVAILABLE). */
  unavailable?: boolean;
  /** Not ticked: stays in the cart and is left out of the next order. */
  skipped?: boolean;
}

/** What the customer wants from one restaurant. The ticked lines become one order. */
export interface CartBasket {
  restaurant: CartRestaurant;
  lines: CartLine[];
  /** Note for this restaurant. */
  note: string;
}

export interface CartState {
  ownerId: string | null;
  baskets: CartBasket[];
}

export interface AddItemInput {
  restaurant: CartRestaurant;
  item: { id: string; name: string; imageUrl?: string; priceCents: number };
  quantity?: number;
  specialInstructions?: string;
}

export type AddResult =
  | { status: 'added'; line: CartLine; clamped: boolean }
  | { status: 'max_lines' }
  | { status: 'max_quantity'; line: CartLine };

export interface OrderedItem {
  menuItemId: string;
  quantity: number;
  specialInstructions?: string;
}

export interface RemovedLine {
  line: CartLine;
  index: number;
  /** The basket it came from, so Undo also works after its last line was removed. */
  restaurant: CartRestaurant;
  note: string;
  basketIndex: number;
}

/** A basket with its totals, for the screens. */
export interface CartBasketView extends CartBasket {
  itemCount: number;
  subtotalCents: number;
  /** The ticked lines, with their totals: what checkout orders. */
  selected: CartLine[];
  selectedCount: number;
  selectedCents: number;
  /** A ticked line is unavailable. */
  hasUnavailable: boolean;
}

export interface CartContextValue {
  /** False until the stored cart has been read. */
  hydrated: boolean;
  /** One per restaurant, in the order they were started. */
  baskets: CartBasketView[];
  /** Totals over every basket. */
  itemCount: number;
  subtotalCents: number;
  isEmpty: boolean;
  addItem: (input: AddItemInput) => AddResult;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => RemovedLine | null;
  restoreLine: (removed: RemovedLine) => void;
  setNote: (restaurantId: string, note: string) => void;
  markUnavailable: (menuItemIds: string[]) => void;
  /** Tick or untick a line for the next order. */
  setSelected: (key: string, selected: boolean) => void;
  /** After an order is placed: takes out what was ordered and keeps the rest. */
  removeOrdered: (restaurantId: string, items: OrderedItem[]) => void;
}

export const EMPTY_CART: CartState = { ownerId: null, baskets: [] };

const clampQuantity = (n: number) =>
  Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(Number.isFinite(n) ? n : 1)));

export const lineKey = (menuItemId: string, instructions: string) =>
  `${menuItemId}::${instructions.trim().toLowerCase()}`;

/** A basket without lines is gone. */
function normalize(state: CartState): CartState {
  if (state.baskets.every((b) => b.lines.length > 0)) return state;
  return { ...state, baskets: state.baskets.filter((b) => b.lines.length > 0) };
}

const mapLines = (state: CartState, change: (line: CartLine) => CartLine): CartState => ({
  ...state,
  baskets: state.baskets.map((b) => ({ ...b, lines: b.lines.map(change) })),
});

function parseLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (l): l is CartLine =>
        !!l &&
        typeof l.menuItemId === 'string' &&
        typeof l.name === 'string' &&
        Number.isInteger(l.unitPriceCents) &&
        Number.isFinite(l.quantity),
    )
    .slice(0, MAX_CART_LINES)
    .map((l) => {
      const specialInstructions =
        typeof l.specialInstructions === 'string' ? l.specialInstructions.slice(0, MAX_INSTRUCTIONS_LENGTH) : '';
      return {
        key: lineKey(l.menuItemId, specialInstructions),
        menuItemId: l.menuItemId,
        name: l.name,
        imageUrl: typeof l.imageUrl === 'string' ? l.imageUrl : '',
        unitPriceCents: l.unitPriceCents,
        quantity: clampQuantity(l.quantity),
        specialInstructions,
        unavailable: l.unavailable === true ? true : undefined,
        skipped: l.skipped === true ? true : undefined,
      };
    });
}

function parseBasket(value: unknown): CartBasket | null {
  const data = value as Partial<CartBasket> | null;
  const r = data?.restaurant;
  if (!data || !r || typeof r.id !== 'string' || typeof r.name !== 'string') return null;
  return {
    restaurant: { id: r.id, name: r.name, logoUrl: r.logoUrl },
    lines: parseLines(data.lines),
    note: typeof data.note === 'string' ? data.note.slice(0, MAX_NOTE_LENGTH) : '',
  };
}

/** Reads whatever was stored; anything malformed is left out. */
export function parseStoredCart(raw: string | null): CartState {
  if (!raw) return EMPTY_CART;
  try {
    const data = JSON.parse(raw) as { ownerId?: unknown; baskets?: unknown };
    // Carts saved before several restaurants were allowed are one basket at the top level.
    const stored: unknown[] = Array.isArray(data.baskets) ? data.baskets : [data];
    const seen = new Set<string>();
    const baskets = stored.map(parseBasket).filter((b): b is CartBasket => {
      if (!b || seen.has(b.restaurant.id)) return false;
      seen.add(b.restaurant.id);
      return true;
    });
    return normalize({ ownerId: typeof data.ownerId === 'string' ? data.ownerId : null, baskets });
  } catch {
    return EMPTY_CART;
  }
}

/** Pure add: returns the next state (unchanged when refused) and the result for the screen. */
export function addToState(
  state: CartState,
  input: AddItemInput,
  { ownerId = state.ownerId }: { ownerId?: string | null } = {},
): { next: CartState; result: AddResult } {
  const basket = state.baskets.find((b) => b.restaurant.id === input.restaurant.id);
  const lines = basket?.lines ?? [];
  const withLines = (nextLines: CartLine[]): CartState => {
    const updated: CartBasket = { restaurant: { ...input.restaurant }, lines: nextLines, note: basket?.note ?? '' };
    return {
      ...state,
      ownerId,
      baskets: basket ? state.baskets.map((b) => (b === basket ? updated : b)) : [...state.baskets, updated],
    };
  };

  const instructions = (input.specialInstructions ?? '').trim().slice(0, MAX_INSTRUCTIONS_LENGTH);
  const key = lineKey(input.item.id, instructions);
  const wanted = clampQuantity(input.quantity ?? 1);
  const existing = lines.find((l) => l.key === key);

  if (existing) {
    if (existing.quantity >= MAX_LINE_QUANTITY) {
      return { next: state, result: { status: 'max_quantity', line: existing } };
    }
    const total = existing.quantity + wanted;
    const line: CartLine = {
      ...existing,
      name: input.item.name,
      imageUrl: input.item.imageUrl ?? existing.imageUrl,
      unitPriceCents: input.item.priceCents,
      quantity: Math.min(MAX_LINE_QUANTITY, total),
      unavailable: undefined,
      skipped: undefined,
    };
    return {
      next: withLines(lines.map((l) => (l.key === key ? line : l))),
      result: { status: 'added', line, clamped: total > MAX_LINE_QUANTITY },
    };
  }

  if (lines.length >= MAX_CART_LINES) return { next: state, result: { status: 'max_lines' } };

  const line: CartLine = {
    key,
    menuItemId: input.item.id,
    name: input.item.name,
    imageUrl: input.item.imageUrl ?? '',
    unitPriceCents: input.item.priceCents,
    quantity: wanted,
    specialInstructions: instructions,
  };
  return { next: withLines([...lines, line]), result: { status: 'added', line, clamped: false } };
}

export const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  // Read the auth context directly (not useAuth) so the cart also works outside AuthProvider (tests).
  const userId = useContext(AuthContext)?.user?.id ?? null;
  const userIdRef = useRef(userId);
  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  const [state, setState] = useState<CartState>(EMPTY_CART);
  const stateRef = useRef<CartState>(EMPTY_CART);
  const [hydrated, setHydrated] = useState(false);
  const touchedBeforeHydration = useRef(false);

  /** Applies a change synchronously to the ref (so quick double taps see it) and to React state. */
  const commit = useCallback((next: CartState) => {
    if (next === stateRef.current) return;
    const normalized = normalize(next);
    stateRef.current = normalized;
    touchedBeforeHydration.current = true;
    setState(normalized);
  }, []);

  // Load the stored cart once.
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(CART_STORAGE_KEY)
      .catch(() => null)
      .then((raw) => {
        if (cancelled) return;
        // Something was added while we were reading: keep it rather than overwrite it.
        if (!touchedBeforeHydration.current) {
          const stored = parseStoredCart(raw);
          stateRef.current = stored;
          setState(stored);
        }
        setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save every change after loading.
  useEffect(() => {
    if (!hydrated) return;
    const save =
      state.baskets.length === 0 && !state.ownerId
        ? AsyncStorage.removeItem(CART_STORAGE_KEY)
        : AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
    save.catch(() => {
      // Storage full or unavailable: the cart still works for this session.
    });
  }, [state, hydrated]);

  // Another customer signed in on this device: their cart starts empty.
  useEffect(() => {
    if (!hydrated || !userId) return;
    const current = stateRef.current;
    if (current.ownerId && current.ownerId !== userId) commit({ ...EMPTY_CART, ownerId: userId });
    else if (!current.ownerId) commit({ ...current, ownerId: userId });
  }, [hydrated, userId, commit]);

  const addItem = useCallback<CartContextValue['addItem']>(
    (input) => {
      const { next, result } = addToState(stateRef.current, input, {
        ownerId: userIdRef.current ?? stateRef.current.ownerId,
      });
      commit(next);
      return result;
    },
    [commit],
  );

  const setQuantity = useCallback<CartContextValue['setQuantity']>(
    (key, quantity) => {
      commit(mapLines(stateRef.current, (l) => (l.key === key ? { ...l, quantity: clampQuantity(quantity) } : l)));
    },
    [commit],
  );

  const removeLine = useCallback<CartContextValue['removeLine']>(
    (key) => {
      const s = stateRef.current;
      const basketIndex = s.baskets.findIndex((b) => b.lines.some((l) => l.key === key));
      if (basketIndex < 0) return null;
      const { restaurant, note, lines } = s.baskets[basketIndex];
      const index = lines.findIndex((l) => l.key === key);
      const removed: RemovedLine = { line: lines[index], index, restaurant, note, basketIndex };
      commit({
        ...s,
        baskets: s.baskets.map((b, i) => (i === basketIndex ? { ...b, lines: lines.filter((l) => l.key !== key) } : b)),
      });
      return removed;
    },
    [commit],
  );

  const restoreLine = useCallback<CartContextValue['restoreLine']>(
    ({ line, index, restaurant, note, basketIndex }) => {
      const s = stateRef.current;
      const baskets = [...s.baskets];
      const at = baskets.findIndex((b) => b.restaurant.id === restaurant.id);
      if (at < 0) {
        baskets.splice(Math.min(basketIndex, baskets.length), 0, { restaurant, note, lines: [line] });
      } else {
        const lines = [...baskets[at].lines];
        if (lines.length >= MAX_CART_LINES || lines.some((l) => l.key === line.key)) return;
        lines.splice(Math.min(index, lines.length), 0, line);
        baskets[at] = { ...baskets[at], lines };
      }
      commit({ ...s, baskets });
    },
    [commit],
  );

  const setNote = useCallback<CartContextValue['setNote']>(
    (restaurantId, note) => {
      const s = stateRef.current;
      commit({
        ...s,
        baskets: s.baskets.map((b) =>
          b.restaurant.id === restaurantId ? { ...b, note: note.slice(0, MAX_NOTE_LENGTH) } : b,
        ),
      });
    },
    [commit],
  );

  const markUnavailable = useCallback<CartContextValue['markUnavailable']>(
    (menuItemIds) => {
      const ids = new Set(menuItemIds);
      commit(mapLines(stateRef.current, (l) => (ids.has(l.menuItemId) ? { ...l, unavailable: true } : l)));
    },
    [commit],
  );

  const setSelected = useCallback<CartContextValue['setSelected']>(
    (key, selected) => {
      commit(mapLines(stateRef.current, (l) => (l.key === key ? { ...l, skipped: selected ? undefined : true } : l)));
    },
    [commit],
  );

  const removeOrdered = useCallback<CartContextValue['removeOrdered']>(
    (restaurantId, items) => {
      const ordered = new Map(items.map((i) => [lineKey(i.menuItemId, i.specialInstructions ?? ''), i.quantity]));
      const s = stateRef.current;
      commit({
        ...s,
        baskets: s.baskets.map((b) =>
          b.restaurant.id !== restaurantId
            ? b
            : {
                ...b,
                note: '',
                // What is left is ticked again, ready for the next order.
                lines: b.lines
                  .map((l) => ({ ...l, quantity: l.quantity - (ordered.get(l.key) ?? 0), skipped: undefined }))
                  .filter((l) => l.quantity > 0),
              },
        ),
      });
    },
    [commit],
  );

  const value = useMemo<CartContextValue>(() => {
    const count = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.quantity, 0);
    const cents = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
    const baskets = state.baskets.map((b) => {
      const selected = b.lines.filter((l) => !l.skipped);
      return {
        ...b,
        itemCount: count(b.lines),
        subtotalCents: cents(b.lines),
        selected,
        selectedCount: count(selected),
        selectedCents: cents(selected),
        hasUnavailable: selected.some((l) => l.unavailable),
      };
    });
    return {
      hydrated,
      baskets,
      itemCount: baskets.reduce((sum, b) => sum + b.itemCount, 0),
      subtotalCents: baskets.reduce((sum, b) => sum + b.subtotalCents, 0),
      isEmpty: baskets.length === 0,
      addItem,
      setQuantity,
      removeLine,
      restoreLine,
      setNote,
      markUnavailable,
      setSelected,
      removeOrdered,
    };
  }, [state, hydrated, addItem, setQuantity, removeLine, restoreLine, setNote, markUnavailable, setSelected, removeOrdered]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
