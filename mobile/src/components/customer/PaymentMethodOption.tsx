/**
 * PaymentMethodOption — RadioCard for one payment method at Checkout (C10), with helper text
 * ("You'll pay the restaurant's ZAAD merchant number after placing the order").
 * Wrap the options in a View with accessibilityRole="radiogroup".
 *
 * | Prop     | Type          | Default | Notes |
 * |----------|---------------|---------|-------|
 * | method   | PaymentMethod | —       | |
 * | selected | boolean       | —       | |
 * | onPress  | () => void    | —       | |
 * | fulfillment | FulfillmentType | 'pickup' | Cash wording: "Pay in cash on pickup / delivery". |
 * | testID   | string        | —       | |
 */
import type { FulfillmentType } from '../../constants/orderStatus';
import { PAYMENT_METHOD_LABEL, type PaymentMethod } from '../../constants/payment';
import { RadioCard } from '../ui';

export interface PaymentMethodOptionProps {
  method: PaymentMethod;
  selected: boolean;
  onPress: () => void;
  fulfillment?: FulfillmentType;
  testID?: string;
}

export function paymentMethodHelp(method: PaymentMethod, fulfillment: FulfillmentType = 'pickup') {
  if (method === 'cash') return `Pay in cash on ${fulfillment === 'delivery' ? 'delivery' : 'pickup'}.`;
  return `You'll pay the restaurant's ${PAYMENT_METHOD_LABEL[method]} merchant number after placing the order.`;
}

export function PaymentMethodOption({ method, selected, onPress, fulfillment, testID }: PaymentMethodOptionProps) {
  return (
    <RadioCard
      title={PAYMENT_METHOD_LABEL[method]}
      description={paymentMethodHelp(method, fulfillment)}
      selected={selected}
      onPress={onPress}
      icon={method === 'cash' ? 'cash-outline' : 'phone-portrait-outline'}
      testID={testID}
    />
  );
}
