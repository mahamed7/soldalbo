/**
 * OrderCard — order in the Orders tab (UI_UX_GUIDE §5): restaurant logo and name, order number,
 * date · item count, total and StatusBadge. Active orders show a progress bar.
 *
 * | Prop    | Type       | Default | Notes |
 * |---------|------------|---------|-------|
 * | order   | Order      | —       | Summary shape from GET /orders is enough. |
 * | onPress | () => void | —       | Opens tracking. |
 * | testID  | string     | —       | |
 */
import { StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../../api/client';
import { isFinalStatus } from '../../constants/orderStatus';
import { colors, radius, spacing, typography } from '../../theme';
import type { Order } from '../../types/api';
import { formatDateTime } from '../../utils/formatDate';
import { formatMoney } from '../../utils/formatMoney';
import { Avatar, Card, PriceText } from '../ui';
import { customerStatusLabel, orderProgress, pluralize } from './display';
import { OrderStatusBadge } from './OrderStatusBadge';

export interface OrderCardProps {
  order: Order;
  onPress: () => void;
  testID?: string;
}

export function OrderCard({ order, onPress, testID }: OrderCardProps) {
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  const active = !isFinalStatus(order.status);
  const progress = orderProgress(order.status, order.fulfillmentType);

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`Order ${order.orderNumber} from ${order.restaurant.name}, ${customerStatusLabel(
        order.status,
      )}, ${pluralize(count, 'item')}, total ${formatMoney(order.totalCents)}`}
      testID={testID}
      style={styles.card}
    >
      <View style={styles.top}>
        <Avatar name={order.restaurant.name} imageUrl={assetUrl(order.restaurant.logoUrl)} size={44} />
        <View style={styles.title}>
          <Text style={styles.name} numberOfLines={1}>
            {order.restaurant.name ?? 'Restaurant'}
          </Text>
          <Text style={styles.number}>{order.orderNumber}</Text>
        </View>
      </View>
      <View style={styles.statusRow}>
        <OrderStatusBadge status={order.status} />
      </View>
      <View style={styles.bottom}>
        <Text style={styles.meta} numberOfLines={1}>
          {formatDateTime(order.createdAt)} · {pluralize(count, 'item')}
        </Text>
        <PriceText cents={order.totalCents} />
      </View>
      {active ? (
        <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xs },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
  name: { ...typography.h3, color: colors.charcoal },
  number: { ...typography.caption, color: colors.textSecondary },
  statusRow: { flexDirection: 'row' },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  meta: { ...typography.caption, color: colors.textSecondary, flexShrink: 1 },
  track: { height: 4, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 4, borderRadius: radius.pill, backgroundColor: colors.primary },
});
