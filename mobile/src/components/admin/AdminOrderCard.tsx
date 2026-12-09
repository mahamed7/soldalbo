/**
 * AdminOrderCard — order in the admin lists (A2 recent orders, A3 Orders): number, elapsed time
 * (turns warning after 10 min pending), customer, items summary, fulfilment, total, StatusBadge +
 * PaymentBadge. Pending cards show inline Reject / Accept when the handlers are given.
 *
 * | Prop     | Type        | Default | Notes |
 * |----------|-------------|---------|-------|
 * | order    | Order       | —       | Summary order (GET /admin/orders). |
 * | onPress  | () => void  | —       | Opens order details. |
 * | onAccept | () => void  | —       | Pending only. |
 * | onReject | () => void  | —       | Pending only. |
 * | now      | number      | Date.now() | For tests. |
 * | testID   | string      | —       | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import type { Order } from '../../types/api';
import { colors, spacing, typography } from '../../theme';
import { timeAgo } from '../../utils/formatDate';
import { Button, Card, PaymentBadge, PriceText, StatusBadge } from '../ui';
import { isPendingTooLong, itemsSummary } from './orderActions';

export interface AdminOrderCardProps {
  order: Order;
  onPress?: () => void;
  onAccept?: () => void;
  onReject?: () => void;
  now?: number;
  testID?: string;
}

export function AdminOrderCard({ order, onPress, onAccept, onReject, now, testID }: AdminOrderCardProps) {
  const pending = order.status === 'pending';
  const late = isPendingTooLong(order, now);
  const name = order.customer?.name ?? order.contact.name;
  const delivery = order.fulfillmentType === 'delivery';
  const place = delivery ? order.deliveryAddress?.district : undefined;
  const elapsed = timeAgo(order.createdAt, now);

  return (
    <Card
      onPress={onPress}
      highlight={pending ? 'warning' : undefined}
      accessibilityLabel={`Order ${order.orderNumber} from ${name}, ${elapsed}`}
      testID={testID}
      style={styles.card}
    >
      <View style={styles.row}>
        <Text style={styles.number} numberOfLines={1}>
          {order.orderNumber}
        </Text>
        <View style={styles.time}>
          <Ionicons
            name="time-outline"
            size={14}
            color={late ? colors.warning : colors.textSecondary}
          />
          <Text
            style={[styles.timeText, late && styles.late]}
            testID={testID ? `${testID}-time` : undefined}
          >
            {elapsed}
          </Text>
        </View>
      </View>

      <View>
        <Text style={styles.customer} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.items} numberOfLines={2}>
          {itemsSummary(order.items)}
        </Text>
      </View>

      <View style={styles.row}>
        <View style={styles.fulfilment}>
          <Ionicons
            name={delivery ? 'bicycle-outline' : 'storefront-outline'}
            size={16}
            color={colors.textSecondary}
          />
          <Text style={styles.meta} numberOfLines={1}>
            {delivery ? `Delivery${place ? ` · ${place}` : ''}` : 'Pickup'}
          </Text>
        </View>
        <PriceText cents={order.totalCents} />
      </View>

      <View style={styles.badges}>
        <StatusBadge status={order.status} />
        <PaymentBadge status={order.payment?.status ?? order.paymentStatus} method={order.paymentMethod} />
      </View>

      {pending && (onAccept || onReject) ? (
        <View style={styles.actions}>
          {onReject ? (
            <Button
              title="Reject"
              variant="outline"
              size="md"
              onPress={onReject}
              style={styles.action}
              accessibilityLabel={`Reject order ${order.orderNumber}`}
              testID={testID ? `${testID}-reject` : 'order-card-reject'}
            />
          ) : null}
          {onAccept ? (
            <Button
              title="Accept"
              size="md"
              onPress={onAccept}
              style={styles.action}
              accessibilityLabel={`Accept order ${order.orderNumber}`}
              testID={testID ? `${testID}-accept` : 'order-card-accept'}
            />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  number: { ...typography.h3, color: colors.charcoal, flexShrink: 1 },
  time: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  timeText: { ...typography.caption, color: colors.textSecondary },
  late: { fontFamily: typography.bodyMedium.fontFamily, color: colors.warningText },
  customer: { ...typography.bodyMedium, color: colors.charcoal },
  items: { ...typography.caption, color: colors.textSecondary },
  fulfilment: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, flexShrink: 1 },
  meta: { ...typography.caption, color: colors.textSecondary, flexShrink: 1 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
