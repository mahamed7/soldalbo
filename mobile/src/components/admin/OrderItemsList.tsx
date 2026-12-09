/**
 * OrderItemsList — A4 "Items (n)" card body: quantity × name, line total, special instructions
 * highlighted in `warningSoft`, then subtotal, delivery fee and total.
 *
 * | Prop   | Type   | Default | Notes |
 * |--------|--------|---------|-------|
 * | order  | Pick<Order, 'items' \| 'subtotalCents' \| 'deliveryFeeCents' \| 'totalCents' \| 'fulfillmentType'> | — | |
 * | testID | string | —       | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import type { Order } from '../../types/api';
import { colors, fonts, radius, spacing, typography } from '../../theme';
import { formatMoney } from '../../utils/formatMoney';
import { Divider } from '../ui';
import { InfoRow } from './InfoRow';

export interface OrderItemsListProps {
  order: Pick<Order, 'items' | 'subtotalCents' | 'deliveryFeeCents' | 'totalCents' | 'fulfillmentType'>;
  testID?: string;
}

export function OrderItemsList({ order, testID }: OrderItemsListProps) {
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <View style={styles.wrap} testID={testID}>
      <Text style={styles.heading} accessibilityRole="header">
        Items ({count})
      </Text>
      {order.items.map((item, index) => (
        <View key={`${item.menuItem}-${index}`} style={styles.item}>
          <View style={styles.line}>
            <Text style={styles.name}>
              <Text style={styles.qty}>{item.quantity}× </Text>
              {item.name}
            </Text>
            <Text style={styles.lineTotal}>{formatMoney(item.lineTotalCents)}</Text>
          </View>
          {item.specialInstructions ? (
            <View style={styles.note} accessibilityLabel={`Instructions: ${item.specialInstructions}`}>
              <Ionicons name="create-outline" size={16} color={colors.warningText} />
              <Text style={styles.noteText}>“{item.specialInstructions}”</Text>
            </View>
          ) : null}
        </View>
      ))}
      <Divider spacing={spacing.xxs} />
      <InfoRow label="Subtotal" value={formatMoney(order.subtotalCents)} />
      {order.fulfillmentType === 'delivery' || order.deliveryFeeCents > 0 ? (
        <InfoRow label="Delivery fee" value={formatMoney(order.deliveryFeeCents)} />
      ) : null}
      <InfoRow label="Total" value={formatMoney(order.totalCents)} strong />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  heading: { ...typography.h3, color: colors.charcoal, marginBottom: spacing.xxs },
  item: { gap: spacing.xs },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  name: { ...typography.body, color: colors.charcoal, flex: 1 },
  qty: { fontFamily: fonts.semibold, color: colors.primaryText },
  lineTotal: { ...typography.bodyMedium, color: colors.charcoal },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  noteText: { ...typography.caption, color: colors.charcoal, flex: 1 },
});
