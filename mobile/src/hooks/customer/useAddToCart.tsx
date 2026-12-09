// Adds to the cart with the "Start a new cart?" flow (UI_UX_GUIDE C8b) and feedback toasts.
// Render the returned `dialog` once in the screen.
import { useState, type ReactNode } from 'react';
import { ConfirmDialog, useToast } from '../../components/ui';
import {
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  useCart,
  type AddItemInput,
  type AddResult,
  type CartLine,
  type CartRestaurant,
} from '../../store/CartContext';

interface Pending {
  input: AddItemInput;
  current: CartRestaurant;
  onAdded?: (line: CartLine) => void;
}

export function useAddToCart({ toastOffset }: { toastOffset?: number } = {}): {
  add: (input: AddItemInput, onAdded?: (line: CartLine) => void) => AddResult;
  dialog: ReactNode;
} {
  const cart = useCart();
  const toast = useToast();
  const [pending, setPending] = useState<Pending | null>(null);
  const opts = toastOffset ? { bottomOffset: toastOffset } : undefined;

  const report = (result: AddResult, input: AddItemInput, onAdded?: (line: CartLine) => void) => {
    switch (result.status) {
      case 'added':
        if (result.clamped) {
          toast.show(`You can order up to ${MAX_LINE_QUANTITY} of one item.`, opts);
        } else {
          toast.success(`Added ${input.quantity ?? 1}× ${input.item.name} to your cart`, opts);
        }
        onAdded?.(result.line);
        break;
      case 'max_quantity':
        toast.error(`You already have ${MAX_LINE_QUANTITY} of ${result.line.name} in your cart.`, opts);
        break;
      case 'max_lines':
        toast.error(`Your cart can hold up to ${MAX_CART_LINES} different items.`, opts);
        break;
      default:
        break;
    }
  };

  const add = (input: AddItemInput, onAdded?: (line: CartLine) => void) => {
    const result = cart.addItem(input);
    if (result.status === 'different_restaurant') {
      setPending({ input, current: result.currentRestaurant, onAdded });
    } else {
      report(result, input, onAdded);
    }
    return result;
  };

  const dialog = (
    <ConfirmDialog
      visible={pending !== null}
      title="Start a new cart?"
      message={
        pending
          ? `Your cart from ${pending.current.name} will be cleared.`
          : undefined
      }
      confirmLabel="Start new cart"
      cancelLabel="Keep my cart"
      onConfirm={() => {
        if (!pending) return;
        const result = cart.addItem(pending.input, { replace: true });
        setPending(null);
        report(result, pending.input, pending.onAdded);
      }}
      onCancel={() => setPending(null)}
      testID="new-cart-dialog"
    />
  );

  return { add, dialog };
}
