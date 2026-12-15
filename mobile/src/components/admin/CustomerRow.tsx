/**
 * CustomerRow — A11 row: initials, name, phone, orders count, total spent, last order.
 *
 * | Prop     | Type             | Default | Notes |
 * |----------|------------------|---------|-------|
 * | summary  | CustomerSummary  | —       | Row from GET /admin/customers. |
 * | onPress  | () => void       | —       | Opens customer details. |
 * | testID   | string           | —       | |
 */
import { StyleSheet, Text, View } from 'react-native';
import type { CustomerSummary } from '../../api/admin';
import { colors, spacing, typography } from '../../theme';
import { timeAgo } from '../../utils/formatDate';
import { formatMoney } from '../../utils/formatMoney';
import { formatPhone } from '../../utils/phone';
import { Avatar, Card } from '../ui';

export interface CustomerRowProps {
  summary: CustomerSummary;
  onPress: () => void;
  testID?: string;
}

export function CustomerRow({ summary, onPress, testID }: CustomerRowProps) {
  const { customer, orderCount, totalSpentCents, lastOrderAt } = summary;
  const orders = `${orderCount} ${orderCount === 1 ? 'order' : 'orders'}`;
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${customer.name}, ${orders}, spent ${formatMoney(totalSpentCents)}`}
      style={styles.card}
      testID={testID}
    >
      <Avatar name={customer.name} size={44} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {customer.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {formatPhone(customer.phone)}
        </Text>
        <Text style={styles.meta} numberOfLines={2}>
          {orders} · last {timeAgo(lastOrderAt).toLowerCase()}
        </Text>
      </View>
      <View style={styles.spent}>
        <Text style={styles.amount}>{formatMoney(totalSpentCents)}</Text>
        <Text style={styles.caption}>spent</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  body: { flex: 1, gap: 2 },
  name: { ...typography.bodyMedium, color: colors.charcoal },
  meta: { ...typography.caption, color: colors.textSecondary },
  spent: { alignItems: 'flex-end' },
  amount: { ...typography.price, color: colors.charcoal },
  caption: { ...typography.label, color: colors.textSecondary },
});
