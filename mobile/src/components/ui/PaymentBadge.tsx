/**
 * PaymentBadge — payment status pill. Label and colours come from PAYMENT_STATUS_META
 * (src/constants/payment.ts). Never shows "Paid" unless status is 'confirmed'.
 *
 * | Prop   | Type           | Default | Notes |
 * |--------|----------------|---------|-------|
 * | status | PaymentStatus  | —       | 'pending' \| 'submitted' \| 'confirmed' \| 'rejected' \| 'refunded'. |
 * | method | PaymentMethod  | —       | Pass it so a pending *cash* payment shows the neutral "Pay on pickup / delivery" (UI_UX_GUIDE §6). |
 * | label  | string         | meta    | Override (e.g. admin wording "Payment needed"). |
 * | style  | StyleProp<ViewStyle> | — | |
 * | testID | string         | —       | |
 */
import type { StyleProp, ViewStyle } from 'react-native';
import {
  PAYMENT_STATUS_META,
  type PaymentMethod,
  type PaymentStatus,
} from '../../constants/payment';
import { Badge } from './Badge';

export interface PaymentBadgeProps {
  status: PaymentStatus;
  method?: PaymentMethod;
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// UI_UX_GUIDE §6 "pending (cash)". Proposed for src/constants/payment.ts (Main Agent).
const CASH_PENDING = { label: 'Pay on pickup / delivery', color: 'textSecondary', soft: 'border' } as const;

export function PaymentBadge({ status, method, label, style, testID }: PaymentBadgeProps) {
  const meta = method === 'cash' && status === 'pending' ? CASH_PENDING : PAYMENT_STATUS_META[status];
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
