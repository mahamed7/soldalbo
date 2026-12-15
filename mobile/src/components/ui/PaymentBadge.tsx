/**
 * PaymentBadge — payment status pill. Label and colours come from PAYMENT_STATUS_META
 * (src/constants/payment.ts). Never shows "Paid" unless status is 'confirmed'.
 *
 * | Prop   | Type           | Default | Notes |
 * |--------|----------------|---------|-------|
 * | status | PaymentStatus  | —       | 'pending' \| 'submitted' \| 'confirmed' \| 'rejected' \| 'refunded'. |
 * | method | PaymentMethod  | —       | Pass it so a pending *cash* payment shows the neutral "Pay on pickup / delivery" (UI_UX_GUIDE §6). |
 * | fulfillmentType | 'pickup' \| 'delivery' | — | Makes the cash label exact: "Pay on delivery". |
 * | orderClosed | boolean | false | Rejected or cancelled order: an unpaid payment shows "Not charged". |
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
  fulfillmentType?: 'pickup' | 'delivery';
  orderClosed?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// UI_UX_GUIDE §6 "pending (cash)". Proposed for src/constants/payment.ts (Main Agent).
const CASH_PENDING = { label: 'Pay on pickup / delivery', color: 'textSecondary', soft: 'border' } as const;

// A rejected or cancelled order that was never paid: nobody has to pay any more.
const NOT_CHARGED = { label: 'Not charged', color: 'textSecondary', soft: 'border' } as const;

export function PaymentBadge({ status, method, fulfillmentType, orderClosed = false, label, style, testID }: PaymentBadgeProps) {
  const waiting = status === 'pending';
  const meta =
    waiting && orderClosed
      ? NOT_CHARGED
      : waiting && method === 'cash'
        ? fulfillmentType
          ? { ...CASH_PENDING, label: `Pay on ${fulfillmentType}` }
          : CASH_PENDING
        : PAYMENT_STATUS_META[status];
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
