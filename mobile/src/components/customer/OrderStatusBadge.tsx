/**
 * OrderStatusBadge — StatusBadge with the customer wording (pending → "Waiting for restaurant").
 *
 * | Prop   | Type        | Default | Notes |
 * |--------|-------------|---------|-------|
 * | status | OrderStatus | —       | |
 * | style  | StyleProp<ViewStyle> | — | |
 * | testID | string      | —       | |
 */
import type { StyleProp, ViewStyle } from 'react-native';
import type { OrderStatus } from '../../constants/orderStatus';
import { StatusBadge } from '../ui';
import { customerStatusLabel } from './display';

export function OrderStatusBadge({
  status,
  style,
  testID,
}: {
  status: OrderStatus;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return <StatusBadge status={status} label={customerStatusLabel(status)} style={style} testID={testID} />;
}
