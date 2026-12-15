/**
 * PaymentRow — A8 list row: order number, customer, method, amount, reference, PaymentBadge, time.
 * "Paid" only ever appears for confirmed payments (PaymentBadge).
 *
 * | Prop    | Type          | Default | Notes |
 * |---------|---------------|---------|-------|
 * | payment | AdminPayment  | —       | |
 * | onPress | () => void    | —       | Opens payment details. |
 * | testID  | string        | —       | |
 */
import { StyleSheet, Text, View } from 'react-native';
import type { AdminPayment } from '../../api/adminPayments';
import { colors, spacing, typography } from '../../theme';
import { timeAgo } from '../../utils/formatDate';
import { Card, MethodBadge, PaymentBadge, PriceText } from '../ui';

export interface PaymentRowProps {
  payment: AdminPayment;
  onPress: () => void;
  testID?: string;
}

export function PaymentRow({ payment, onPress, testID }: PaymentRowProps) {
  const orderNumber = payment.order?.orderNumber ?? payment.orderNumber ?? 'Order';
  const customer = payment.order?.customer?.name;
  const when = payment.submittedAt ?? (payment as { createdAt?: string }).createdAt;
  return (
    <Card
      onPress={onPress}
      highlight={payment.status === 'submitted' ? 'warning' : undefined}
      accessibilityLabel={`Payment for ${orderNumber}${customer ? ` from ${customer}` : ''}`}
      style={styles.card}
      testID={testID}
    >
      <View style={styles.row}>
        <Text style={styles.number} numberOfLines={1}>
          {orderNumber}
        </Text>
        <PriceText cents={payment.amountCents} />
      </View>
      <View style={styles.row}>
        <Text style={styles.meta} numberOfLines={1}>
          {customer ?? '—'}
          {when ? ` · ${timeAgo(when)}` : ''}
        </Text>
      </View>
      {payment.transactionRef ? (
        <Text style={styles.ref} numberOfLines={1}>
          Ref {payment.transactionRef}
        </Text>
      ) : null}
      <View style={styles.badges}>
        <MethodBadge method={payment.method} />
        <PaymentBadge
          status={payment.status}
          method={payment.method}
          fulfillmentType={payment.order?.fulfillmentType}
          orderClosed={payment.order?.status === 'rejected' || payment.order?.status === 'cancelled'}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  number: { ...typography.h3, color: colors.charcoal, flexShrink: 1 },
  meta: { ...typography.caption, color: colors.textSecondary, flexShrink: 1 },
  ref: { ...typography.bodyMedium, color: colors.charcoal, letterSpacing: 0.5 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xxs },
});
