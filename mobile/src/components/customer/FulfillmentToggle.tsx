/**
 * FulfillmentToggle — Pickup / Delivery segmented control (C10). An option the restaurant does not
 * offer is disabled with the hint "Not offered".
 *
 * | Prop            | Type                            | Default | Notes |
 * |-----------------|---------------------------------|---------|-------|
 * | value           | FulfillmentType                 | —       | |
 * | onChange        | (v: FulfillmentType) => void    | —       | |
 * | pickupEnabled   | boolean                         | —       | |
 * | deliveryEnabled | boolean                         | —       | |
 * | testID          | string                          | 'fulfillment' | Segments: `${testID}-pickup` / `-delivery`. |
 */
import type { FulfillmentType } from '../../constants/orderStatus';
import { SegmentedControl } from '../ui';

export interface FulfillmentToggleProps {
  value: FulfillmentType;
  onChange: (value: FulfillmentType) => void;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  testID?: string;
}

export function FulfillmentToggle({
  value,
  onChange,
  pickupEnabled,
  deliveryEnabled,
  testID = 'fulfillment',
}: FulfillmentToggleProps) {
  return (
    <SegmentedControl<FulfillmentType>
      accessibilityLabel="How do you want it?"
      value={value}
      onChange={onChange}
      testID={testID}
      options={[
        {
          value: 'pickup',
          label: 'Pickup',
          icon: 'storefront-outline',
          disabled: !pickupEnabled,
          hint: 'Not offered',
        },
        {
          value: 'delivery',
          label: 'Delivery',
          icon: 'bicycle-outline',
          disabled: !deliveryEnabled,
          hint: 'Not offered',
        },
      ]}
    />
  );
}
