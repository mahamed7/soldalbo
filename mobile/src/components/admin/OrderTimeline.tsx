/**
 * OrderTimeline — vertical list of what happened to an order (statusHistory): done steps get a
 * green check, the current one an orange ring; rejected/cancelled ends with a red ✕ and the
 * reason (UI_UX_GUIDE §5).
 *
 * | Prop   | Type   | Default | Notes |
 * |--------|--------|---------|-------|
 * | order  | Order  | —       | Needs statusHistory (order details, not list summaries). |
 * | testID | string | —       | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { ORDER_STATUS_META, isFinalStatus } from '../../constants/orderStatus';
import type { Order } from '../../types/api';
import { colors, spacing, typography } from '../../theme';
import { formatDateTime } from '../../utils/formatDate';

export interface OrderTimelineProps {
  order: Pick<Order, 'status' | 'statusHistory' | 'createdAt' | 'rejectionReason' | 'cancellationReason'>;
  testID?: string;
}

const BY_ROLE: Record<string, string> = { admin: 'restaurant', customer: 'customer', system: 'system' };

export function OrderTimeline({ order, testID }: OrderTimelineProps) {
  const history =
    order.statusHistory && order.statusHistory.length > 0
      ? order.statusHistory
      : [{ status: order.status, at: order.createdAt, byRole: 'customer' }];

  return (
    <View testID={testID}>
      {history.map((step, index) => {
        const last = index === history.length - 1;
        const stopped = step.status === 'rejected' || step.status === 'cancelled';
        const current = last && !isFinalStatus(order.status);
        const label = step.status === 'pending' ? 'Order placed' : ORDER_STATUS_META[step.status].label;
        const by = step.byRole && step.status !== 'pending' ? BY_ROLE[step.byRole] : undefined;
        const reason =
          step.status === 'rejected'
            ? order.rejectionReason
            : step.status === 'cancelled'
              ? order.cancellationReason
              : undefined;
        const note = reason ?? ('note' in step ? step.note : undefined);

        return (
          <View key={`${step.status}-${step.at}`} style={styles.step} accessible>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  stopped
                    ? styles.dotStopped
                    : current
                      ? styles.dotCurrent
                      : styles.dotDone,
                ]}
              >
                {stopped ? (
                  <Ionicons name="close" size={14} color={colors.white} />
                ) : current ? null : (
                  <Ionicons name="checkmark" size={14} color={colors.white} />
                )}
              </View>
              {!last ? <View style={styles.line} /> : null}
            </View>
            <View style={styles.body}>
              <Text style={[styles.title, stopped && { color: colors.errorText }]}>{label}</Text>
              <Text style={styles.meta}>
                {formatDateTime(step.at)}
                {by ? ` · by ${by}` : ''}
              </Text>
              {note ? <Text style={styles.note}>{note}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const DOT = 24;

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: spacing.sm },
  rail: { alignItems: 'center', width: DOT },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.success },
  dotCurrent: { borderWidth: 3, borderColor: colors.primary, backgroundColor: colors.surface },
  dotStopped: { backgroundColor: colors.error },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2, minHeight: 16 },
  body: { flex: 1, paddingBottom: spacing.md, gap: 2 },
  title: { ...typography.bodyMedium, color: colors.charcoal },
  meta: { ...typography.caption, color: colors.textSecondary },
  note: { ...typography.caption, color: colors.charcoal },
});
