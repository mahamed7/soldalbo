/**
 * OrderActionBar — A4 sticky footer: the actions getOrderActions() allows for this order, and
 * nothing else. Pending: Reject + Accept. Accepted/preparing: next step + "Cancel order".
 * Ready/out: "Mark completed", disabled with a hint until the payment is confirmed (cash is
 * confirmed in the "Cash received?" dialog). Final orders render nothing.
 *
 * | Prop      | Type                                | Default | Notes |
 * |-----------|-------------------------------------|---------|-------|
 * | order     | Order                               | —       | |
 * | onAction  | (action: OrderActionKind) => void   | —       | accept, reject, start_preparing, ready_for_pickup, out_for_delivery, complete. |
 * | onCancel  | () => void                          | —       | "Cancel order". |
 * | busy      | OrderActionKind \| 'cancel' \| null | null    | Spinner on that button; all buttons wait. |
 * | testID    | string                              | 'order-actions' | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import type { Order } from '../../types/api';
import { colors, spacing, typography } from '../../theme';
import { Button } from '../ui';
import { getOrderActions, type OrderActionKind } from './orderActions';

export interface OrderActionBarProps {
  order: Order;
  onAction: (action: OrderActionKind) => void;
  onCancel: () => void;
  busy?: OrderActionKind | 'cancel' | null;
  testID?: string;
}

/** True when the bar has something to show (callers skip the footer otherwise). */
export function hasOrderActions(order: Order) {
  const plan = getOrderActions(order);
  return Boolean(plan.primary || plan.secondary || plan.canCancel);
}

export function OrderActionBar({ order, onAction, onCancel, busy = null, testID = 'order-actions' }: OrderActionBarProps) {
  const plan = getOrderActions(order);
  if (!plan.primary && !plan.secondary && !plan.canCancel) return null;
  const waiting = busy !== null;
  const { primary, secondary } = plan;

  return (
    <View style={styles.wrap} testID={testID}>
      <View style={styles.row}>
        {secondary ? (
          <Button
            title={secondary.label}
            variant="outline"
            onPress={() => onAction(secondary.kind)}
            loading={busy === secondary.kind}
            disabled={waiting && busy !== secondary.kind}
            style={styles.flex}
            fullWidth={false}
            testID={`${testID}-${secondary.kind}`}
          />
        ) : null}
        {primary ? (
          <Button
            title={primary.label}
            onPress={() => onAction(primary.kind)}
            loading={busy === primary.kind}
            disabled={primary.disabled || (waiting && busy !== primary.kind)}
            accessibilityHint={primary.hint}
            style={styles.flex}
            fullWidth={false}
            testID={`${testID}-${primary.kind}`}
          />
        ) : null}
      </View>
      {primary?.disabled && primary.hint ? (
        <View style={styles.hint} testID={`${testID}-hint`}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.warningText} />
          <Text style={styles.hintText}>{primary.hint}</Text>
        </View>
      ) : null}
      {plan.canCancel ? (
        <Button
          title="Cancel order"
          variant="ghost"
          size="md"
          fullWidth
          onPress={onCancel}
          loading={busy === 'cancel'}
          disabled={waiting && busy !== 'cancel'}
          testID={`${testID}-cancel`}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1, alignSelf: 'auto' },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xxs },
  hintText: { ...typography.caption, color: colors.warningText },
});
