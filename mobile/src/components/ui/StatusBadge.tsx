/**
 * StatusBadge — order status pill. Label and colours come from ORDER_STATUS_META
 * (src/constants/orderStatus.ts), so the mapping lives in one place.
 *
 * | Prop   | Type         | Default | Notes |
 * |--------|--------------|---------|-------|
 * | status | OrderStatus  | —       | 'pending' … 'cancelled'. |
 * | label  | string       | meta    | Override, e.g. the customer wording "Waiting for restaurant" for pending. |
 * | style  | StyleProp<ViewStyle> | — | |
 * | testID | string       | —       | |
 */
import type { StyleProp, ViewStyle } from 'react-native';
import { ORDER_STATUS_META, type OrderStatus } from '../../constants/orderStatus';
import { Badge } from './Badge';

export interface StatusBadgeProps {
  status: OrderStatus;
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function StatusBadge({ status, label, style, testID }: StatusBadgeProps) {
  const meta = ORDER_STATUS_META[status];
  return (
    <Badge
      label={label ?? meta.label}
      color={meta.color}
      soft={meta.soft}
      style={style}
      testID={testID}
    />
  );
}
