// Adds to the cart and tells the customer what happened with a toast.
import { useToast } from '../../components/ui';
import {
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  useCart,
  type AddItemInput,
  type AddResult,
  type CartLine,
} from '../../store/CartContext';

export function useAddToCart({ toastOffset }: { toastOffset?: number } = {}) {
  const cart = useCart();
  const toast = useToast();
  const opts = toastOffset ? { bottomOffset: toastOffset } : undefined;

  return (input: AddItemInput, onAdded?: (line: CartLine) => void): AddResult => {
    const result = cart.addItem(input);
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
        toast.error(`You can order up to ${MAX_CART_LINES} different items from one restaurant.`, opts);
        break;
    }
    return result;
  };
}
