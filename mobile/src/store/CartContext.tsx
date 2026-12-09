/**
 * CartContext (S1-03) — single-restaurant cart, persisted in AsyncStorage.
 *
 * Rules (PROJECT_MASTER / UI_UX_GUIDE C8–C9):
 * - One restaurant at a time. `addItem` from another restaurant returns
 *   `{ status: 'different_restaurant' }`; the screen shows "Start a new cart?" and, on confirm,
 *   calls `addItem(input, { replace: true })`.
 * - Quantity 1–50 per line, at most 30 lines (same limits as server/src/validators/order.schemas.js).
 * - The same item with the same instructions is one line; different instructions make a new line.
 * - Prices here are display-only: the server reprices every order.
 * - The cart belongs to the signed-in customer: when another customer signs in on the device,
 *   the stored cart is dropped.
 * - `clearCart()` after an order is placed.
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
}

export interface CartState {
  ownerId: string | null;
  restaurant: CartRestaurant | null;
  lines: CartLine[];
  note: string;
}

export interface AddItemInput {
  restaurant: CartRestaurant;
  item: { id: string; name: string; imageUrl?: string; priceCents: number };
  quantity?: number;
  specialInstructions?: string;
}

export type AddResult =
  | { status: 'added'; line: CartLine; clamped: boolean }
  | { status: 'different_restaurant'; currentRestaurant: CartRestaurant }
  | { status: 'max_lines' }
  | { status: 'max_quantity'; line: CartLine };

export interface RemovedLine {
  line: CartLine;
  index: number;
  restaurant: CartRestaurant;
}

export interface CartContextValue {
  /** False until the stored cart has been read. */
  hydrated: boolean;
  restaurant: CartRestaurant | null;
  lines: CartLine[];
  note: string;
  itemCount: number;
  subtotalCents: number;
  isEmpty: boolean;
  hasUnavailable: boolean;
  addItem: (input: AddItemInput, options?: { replace?: boolean }) => AddResult;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => RemovedLine | null;
  restoreLine: (removed: RemovedLine) => void;
  setNote: (note: string) => void;
  markUnavailable: (menuItemIds: string[]) => void;
  clearCart: () => void;
}

export const EMPTY_CART: CartState = { ownerId: null, restaurant: null, lines: [], note: '' };

const clampQuantity = (n: number) =>
  Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(Number.isFinite(n) ? n : 1)));

export const lineKey = (menuItemId: string, instructions: string) =>
  `${menuItemId}::${instructions.trim().toLowerCase()}`;

/** Empty carts never keep a restaurant or a note. */
function normalize(state: CartState): CartState {
  if (state.lines.length > 0) return state;
  return { ...state, restaurant: null, note: '' };
}

/** Reads whatever was stored; anything malformed becomes an empty cart. */
export function parseStoredCart(raw: string | null): CartState {
  if (!raw) return EMPTY_CART;
  try {
    const data = JSON.parse(raw) as Partial<CartState>;
    const restaurant =
      data.restaurant && typeof data.restaurant.id === 'string' && typeof data.restaurant.name === 'string'
        ? { id: data.restaurant.id, name: data.restaurant.name, logoUrl: data.restaurant.logoUrl }
        : null;
    const lines = Array.isArray(data.lines)
      ? data.lines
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
            };
          })
      : [];
    if (!restaurant) return EMPTY_CART;
    return normalize({
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : null,
      restaurant,
      lines,
      note: typeof data.note === 'string' ? data.note.slice(0, MAX_NOTE_LENGTH) : '',
    });
  } catch {
    return EMPTY_CART;
  }
}

/** Pure add: returns the next state (unchanged when refused) and the result for the screen. */
export function addToState(
  state: CartState,
  input: AddItemInput,
  { replace = false, ownerId = state.ownerId }: { replace?: boolean; ownerId?: string | null } = {},
): { next: CartState; result: AddResult } {
  const sameRestaurant = !state.restaurant || state.restaurant.id === input.restaurant.id;
  if (!sameRestaurant && !replace && state.lines.length > 0) {
    return { next: state, result: { status: 'different_restaurant', currentRestaurant: state.restaurant! } };
  }
  const base: CartState =
    sameRestaurant && state.lines.length > 0
      ? state
      : { ...EMPTY_CART, note: sameRestaurant ? state.note : '' };

  const instructions = (input.specialInstructions ?? '').trim().slice(0, MAX_INSTRUCTIONS_LENGTH);
  const key = lineKey(input.item.id, instructions);
  const wanted = clampQuantity(input.quantity ?? 1);
  const existing = base.lines.find((l) => l.key === key);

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
    };
    return {
      next: {
        ...base,
        ownerId,
        restaurant: { ...input.restaurant },
        lines: base.lines.map((l) => (l.key === key ? line : l)),
      },
      result: { status: 'added', line, clamped: total > MAX_LINE_QUANTITY },
    };
  }

  if (base.lines.length >= MAX_CART_LINES) return { next: state, result: { status: 'max_lines' } };

  const line: CartLine = {
    key,
    menuItemId: input.item.id,
    name: input.item.name,
    imageUrl: input.item.imageUrl ?? '',
    unitPriceCents: input.item.priceCents,
    quantity: wanted,
    specialInstructions: instructions,
  };
  return {
    next: { ...base, ownerId, restaurant: { ...input.restaurant }, lines: [...base.lines, line] },
    result: { status: 'added', line, clamped: false },
  };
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
      state.lines.length === 0 && !state.ownerId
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
    (input, options) => {
      const { next, result } = addToState(stateRef.current, input, {
        replace: options?.replace,
        ownerId: userIdRef.current ?? stateRef.current.ownerId,
      });
      commit(next);
      return result;
    },
    [commit],
  );

  const setQuantity = useCallback<CartContextValue['setQuantity']>(
    (key, quantity) => {
      const s = stateRef.current;
      if (!s.lines.some((l) => l.key === key)) return;
      commit({
        ...s,
        lines: s.lines.map((l) => (l.key === key ? { ...l, quantity: clampQuantity(quantity) } : l)),
      });
    },
    [commit],
  );

  const removeLine = useCallback<CartContextValue['removeLine']>(
    (key) => {
      const s = stateRef.current;
      const index = s.lines.findIndex((l) => l.key === key);
      if (index < 0 || !s.restaurant) return null;
      const removed: RemovedLine = { line: s.lines[index], index, restaurant: s.restaurant };
      commit({ ...s, lines: s.lines.filter((l) => l.key !== key) });
      return removed;
    },
    [commit],
  );

  const restoreLine = useCallback<CartContextValue['restoreLine']>(
    ({ line, index, restaurant }) => {
      const s = stateRef.current;
      if (s.restaurant && s.restaurant.id !== restaurant.id && s.lines.length > 0) return;
      if (s.lines.length >= MAX_CART_LINES) return;
      if (s.lines.some((l) => l.key === line.key)) return;
      const lines = [...s.lines];
      lines.splice(Math.min(index, lines.length), 0, line);
      commit({ ...s, restaurant: s.restaurant ?? restaurant, lines });
    },
    [commit],
  );

  const setNote = useCallback<CartContextValue['setNote']>(
    (note) => {
      const s = stateRef.current;
      if (s.lines.length === 0) return;
      commit({ ...s, note: note.slice(0, MAX_NOTE_LENGTH) });
    },
    [commit],
  );

  const markUnavailable = useCallback<CartContextValue['markUnavailable']>(
    (menuItemIds) => {
      const ids = new Set(menuItemIds);
      const s = stateRef.current;
      if (!s.lines.some((l) => ids.has(l.menuItemId))) return;
      commit({ ...s, lines: s.lines.map((l) => (ids.has(l.menuItemId) ? { ...l, unavailable: true } : l)) });
    },
    [commit],
  );

  const clearCart = useCallback(() => {
    commit({ ...EMPTY_CART, ownerId: stateRef.current.ownerId });
  }, [commit]);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = state.lines.reduce((sum, l) => sum + l.quantity, 0);
    const subtotalCents = state.lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
    return {
      hydrated,
      restaurant: state.restaurant,
      lines: state.lines,
      note: state.note,
      itemCount,
      subtotalCents,
      isEmpty: state.lines.length === 0,
      hasUnavailable: state.lines.some((l) => l.unavailable),
      addItem,
      setQuantity,
      removeLine,
      restoreLine,
      setNote,
      markUnavailable,
      clearCart,
    };
  }, [state, hydrated, addItem, setQuantity, removeLine, restoreLine, setNote, markUnavailable, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
