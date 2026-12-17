// A4–A4f Order details (UI_UX_GUIDE §8, design/screens/admin/04…12). The sticky action bar only
// offers what the state machine allows (src/components/admin/orderActions.ts).
// 409 INVALID_STATUS_TRANSITION → "This order changed, refreshing"; 422 PAYMENT_NOT_CONFIRMED → toast.
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppError } from '../../../src/api/client';
import {
  actionErrorMessage,
  adminRoutes,
  detailFor,
  getOrderActions,
  InfoRow,
  hasOrderActions,
  OrderActionBar,
  OrderItemsList,
  OrderTimeline,
  paymentStatusOf,
  ReadyTimeSheet,
  ReasonDialog,
  type OrderActionKind,
} from '../../../src/components/admin';
import {
  AppHeader,
  Avatar,
  Banner,
  Card,
  ConfirmDialog,
  ErrorState,
  IconButton,
  LoadingState,
  MethodBadge,
  PaymentBadge,
  PriceText,
  Screen,
  StatusBadge,
  TextLink,
  useToast,
} from '../../../src/components/ui';
import { useAdminOrder, useOrderActions, useRestaurantSettings } from '../../../src/hooks/admin';
import { useAuth } from '../../../src/hooks/useAuth';
import { PAYMENT_METHOD_LABEL } from '../../../src/constants/payment';
import type { Order } from '../../../src/types/api';
import { colors, layout, radius, spacing, typography } from '../../../src/theme';
import { formatDateTime, formatTime, timeAgo } from '../../../src/utils/formatDate';
import { formatMoney } from '../../../src/utils/formatMoney';
import { formatPhone } from '../../../src/utils/phone';

type Busy = OrderActionKind | 'cancel' | null;

const SUCCESS: Partial<Record<OrderActionKind, string>> = {
  start_preparing: 'Marked as preparing',
  ready_for_pickup: 'Marked ready for pickup',
  out_for_delivery: 'Out for delivery',
  complete: 'Order completed',
};

export default function OrderDetails() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const { restaurant: summary } = useAuth();
  const settings = useRestaurantSettings();
  const order = useAdminOrder(id);
  const actions = useOrderActions(id);
  const [busy, setBusy] = useState<Busy>(null);
  const [sheet, setSheet] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cashDialog, setCashDialog] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const o = order.data;

  const onRefresh = async () => {
    setRefreshing(true);
    await order.refetch();
    setRefreshing(false);
  };

  const fail = (err: unknown) => {
    toast.error(actionErrorMessage(err));
    void order.refetch();
  };

  const run = (kind: Exclude<Busy, null>, promise: Promise<Order>, after?: () => void) => {
    setBusy(kind);
    promise
      .then(() => {
        after?.();
        const msg = kind === 'cancel' ? 'Order cancelled' : SUCCESS[kind];
        if (msg) toast.success(msg);
      })
      .catch((err) => {
        after?.();
        fail(err);
      })
      .finally(() => setBusy(null));
  };

  const onAction = (kind: OrderActionKind) => {
    if (!o) return;
    const plan = getOrderActions(o);
    if (kind === 'accept') return setSheet(true);
    if (kind === 'reject') return setRejecting(true);
    if (kind === 'complete' && plan.needsCashConfirm) return setCashDialog(true);
    const status = plan.primary?.kind === kind ? plan.primary.status : undefined;
    if (!status) return;
    run(kind, actions.updateStatus.mutateAsync({ status }));
  };

  const header = (
    <AppHeader
      variant="admin"
      safeTop
      title="Order details"
      right={{ icon: 'refresh', onPress: onRefresh, accessibilityLabel: 'Refresh order' }}
    />
  );

  if (order.isPending) {
    return (
      <Screen edges={['bottom', 'left', 'right']} header={header} statusBarStyle="light" scroll>
        <LoadingState variant="detail" label="Loading order" />
      </Screen>
    );
  }

  if (!o) {
    const notFound = order.error instanceof AppError && order.error.status === 404;
    return (
      <Screen edges={['bottom', 'left', 'right']} header={header} statusBarStyle="light">
        <ErrorState
          title={notFound ? 'Order not found' : undefined}
          error={order.error}
          message={notFound ? 'It may belong to another restaurant or no longer exist.' : undefined}
          onRetry={notFound ? undefined : () => order.refetch()}
          retrying={order.isRefetching}
        />
      </Screen>
    );
  }

  const payment = o.payment;
  const payStatus = paymentStatusOf(o);
  const delivery = o.fulfillmentType === 'delivery';
  const customerName = o.contact.name || o.customer?.name || 'Customer';
  const active = !['completed', 'rejected', 'cancelled'].includes(o.status);

  const footer = hasOrderActions(o) ? (
    <OrderActionBar order={o} onAction={onAction} onCancel={() => setCancelling(true)} busy={busy} />
  ) : undefined;

  return (
    <Screen
      edges={['bottom', 'left', 'right']}
      header={header}
      footer={footer}
      statusBarStyle="light"
      scroll
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
      testID="admin-order-details"
    >
      {order.isError ? <Banner tone="warning" message="Could not refresh. Showing the last copy." /> : null}

      {o.status === 'completed' ? (
        <Banner
          tone="success"
          message={`Completed${o.completedAt ? ` at ${formatTime(o.completedAt)}` : ''}${
            payStatus === 'confirmed' ? ` · paid by ${PAYMENT_METHOD_LABEL[o.paymentMethod]}` : ''
          }`}
          testID="order-completed-banner"
        />
      ) : o.status === 'rejected' || o.status === 'cancelled' ? (
        <Banner
          tone="error"
          title={o.status === 'rejected' ? 'Rejected' : 'Cancelled'}
          message={(o.status === 'rejected' ? o.rejectionReason : o.cancellationReason) ?? 'No reason given'}
        />
      ) : null}

      {/* Summary */}
      <Card style={styles.gap}>
        <View style={[styles.rowBetween, styles.wrapRow]}>
          <Text style={styles.number} selectable numberOfLines={1}>
            {o.orderNumber}
          </Text>
          <StatusBadge status={o.status} />
        </View>
        <Text style={[styles.caption, o.status === 'pending' && styles.pendingText]}>
          Placed {formatDateTime(o.createdAt)} · {timeAgo(o.createdAt)}
        </Text>
        {active && o.estimatedReadyAt ? (
          <Text style={styles.eta}>Ready by about {formatTime(o.estimatedReadyAt)}</Text>
        ) : null}
      </Card>

      {/* Customer */}
      <Card style={styles.gap}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          Customer
        </Text>
        <View style={styles.customer}>
          <Avatar name={customerName} size={44} />
          <View style={styles.flex}>
            <Text style={styles.name}>{customerName}</Text>
            <Text style={styles.caption} selectable>
              {formatPhone(o.contact.phone)}
            </Text>
            {o.customer?.name && o.customer.name !== o.contact.name ? (
              <Text style={styles.caption}>Account: {o.customer.name}</Text>
            ) : null}
            {o.customer?.id ? (
              <TextLink
                label="View customer"
                onPress={() => router.push(adminRoutes.customer(o.customer!.id))}
                className="mt-1 self-start"
                testID="order-view-customer"
              />
            ) : null}
          </View>
          <IconButton
            icon="call-outline"
            color={colors.success}
            background={colors.successSoft}
            accessibilityLabel={`Call ${customerName}`}
            onPress={() =>
              void Linking.openURL(`tel:${o.contact.phone}`).catch(() =>
                toast.error('Could not open the dialer. Use the customer number shown here.'),
              )
            }
          />
        </View>
        <View style={styles.fulfilment}>
          <Ionicons
            name={delivery ? 'bicycle-outline' : 'storefront-outline'}
            size={20}
            color={colors.primary}
          />
          <View style={styles.flex}>
            <Text style={styles.name}>
              {delivery ? `Delivery · ${o.deliveryAddress?.district ?? ''}` : 'Pickup at the restaurant'}
            </Text>
            {delivery && o.deliveryAddress ? (
              <Text style={styles.caption}>
                {[o.deliveryAddress.street, o.deliveryAddress.landmark, o.deliveryAddress.notes]
                  .filter(Boolean)
                  .join(', ')}
              </Text>
            ) : null}
          </View>
        </View>
        {o.customerNote ? (
          <View style={styles.note}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.warningText} />
            <Text style={styles.noteText}>“{o.customerNote}”</Text>
          </View>
        ) : null}
      </Card>

      {/* Items */}
      <Card>
        <OrderItemsList order={o} />
      </Card>

      {/* Payment */}
      <Card
        style={styles.gap}
        highlight={payStatus === 'submitted' ? 'warning' : undefined}
        testID="order-payment-card"
      >
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle} accessibilityRole="header">
            Payment
          </Text>
          <PaymentBadge
            status={payStatus}
            method={o.paymentMethod}
            fulfillmentType={o.fulfillmentType}
            orderClosed={o.status === 'rejected' || o.status === 'cancelled'}
          />
        </View>
        <View style={styles.rowBetween}>
          <MethodBadge method={o.paymentMethod} />
          <PriceText cents={payment?.amountCents ?? o.totalCents} />
        </View>
        {payment?.transactionRef ? (
          <View style={styles.facts}>
            <InfoRow label="Reference" value={payment.transactionRef} selectable />
            {payment.payerPhone ? (
              <InfoRow label="Paid from" value={formatPhone(payment.payerPhone)} selectable />
            ) : null}
          </View>
        ) : null}
        {payment?.rejectionReason ? (
          <Text style={[styles.caption, { color: colors.errorText }]}>Rejected: {payment.rejectionReason}</Text>
        ) : null}
        {payStatus === 'submitted' ? (
          <Text style={styles.caption}>Reference submitted. Check it, then confirm or reject.</Text>
        ) : payStatus === 'processing' ? (
          <Text style={styles.caption}>The customer is approving the payment on their phone.</Text>
        ) : payStatus === 'pending' && o.paymentMethod !== 'cash' ? (
          <Text style={styles.caption}>
            {payment?.payInApp
              ? 'Waiting for the customer to pay in the app.'
              : 'Waiting for the customer to send the reference.'}
          </Text>
        ) : payStatus === 'pending' ? (
          <Text style={styles.caption}>Cash is confirmed when you complete the order.</Text>
        ) : null}
        {payment?.id ? (
          <TextLink
            label={payStatus === 'submitted' ? 'Review payment' : 'Payment details'}
            onPress={() => router.push(adminRoutes.payment(payment.id))}
            className="self-start"
            accessibilityLabel="Open payment details"
            testID="order-payment-link"
          />
        ) : null}
      </Card>

      {/* Timeline */}
      <Card style={styles.gap}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          Timeline
        </Text>
        <OrderTimeline order={o} />
      </Card>

      <ReadyTimeSheet
        visible={sheet}
        orderNumber={o.orderNumber}
        defaultMinutes={settings.data?.avgPrepMinutes ?? summary?.avgPrepMinutes}
        loading={busy === 'accept'}
        onClose={() => setSheet(false)}
        onAccept={(minutes) =>
          run('accept', actions.accept.mutateAsync(minutes), () => setSheet(false))
        }
      />
      <ReasonDialog
        visible={rejecting}
        title={`Reject ${o.orderNumber}?`}
        message="The customer sees this reason."
        placeholder="e.g. We are out of rice today"
        confirmLabel="Reject order"
        loading={busy === 'reject'}
        error={detailFor(actions.reject.error, 'reason')}
        onCancel={() => {
          actions.reject.reset();
          setRejecting(false);
        }}
        onConfirm={(reason) =>
          run('reject', actions.reject.mutateAsync(reason), () => setRejecting(false))
        }
        testID="reject-dialog"
      />
      <ReasonDialog
        visible={cancelling}
        title={`Cancel ${o.orderNumber}?`}
        message="The customer sees this reason. This cannot be undone."
        placeholder="e.g. The kitchen had a power cut"
        confirmLabel="Cancel order"
        loading={busy === 'cancel'}
        error={detailFor(actions.updateStatus.error, 'reason')}
        onCancel={() => setCancelling(false)}
        onConfirm={(reason) =>
          run(
            'cancel',
            actions.updateStatus.mutateAsync({ status: 'cancelled', reason }),
            () => setCancelling(false),
          )
        }
        testID="cancel-dialog"
      />
      <ConfirmDialog
        visible={cashDialog}
        title={`Confirm ${formatMoney(o.totalCents)} cash received?`}
        message="Only confirm if you have the cash. The order is then marked as paid and completed."
        confirmLabel="Yes, cash received"
        loading={busy === 'complete'}
        onCancel={() => setCashDialog(false)}
        onConfirm={() =>
          run(
            'complete',
            actions.updateStatus.mutateAsync({ status: 'completed', confirmCashReceived: true }),
            () => setCashDialog(false),
          )
        }
        testID="cash-dialog"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: layout.cardGap },
  gap: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  wrapRow: { flexWrap: 'wrap' },
  number: { ...typography.h2, color: colors.charcoal, flexShrink: 1 },
  caption: { ...typography.caption, color: colors.textSecondary },
  pendingText: { color: colors.warningText },
  eta: { ...typography.bodyMedium, color: colors.infoText },
  cardTitle: { ...typography.h3, color: colors.charcoal },
  customer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { ...typography.bodyMedium, color: colors.charcoal },
  fulfilment: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  note: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  noteText: { ...typography.caption, color: colors.charcoal, flex: 1 },
  facts: { gap: spacing.xxs },
});
