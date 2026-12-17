// C12 Order tracking (UI_UX_GUIDE §7): order number header, StatusBadge + headline, ETA from
// estimatedReadyAt, OrderTimeline from statusHistory, restaurant contact (tel:), fulfilment info,
// items + totals, payment card (with resubmit when rejected), Cancel (pending only, ConfirmDialog),
// rejection/cancellation reason, and a one-time 1–5 star rating once completed.
// Polls every POLL.customerTracking ms while focused and the status is not final.
import { useState } from 'react';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { Linking, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { assetUrl, AppError } from '../../../src/api/client';
import {
  AppHeader,
  Avatar,
  Banner,
  Button,
  Card,
  ConfirmDialog,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  PriceText,
  Screen,
  TextArea,
  useToast,
} from '../../../src/components/ui';
import {
  OfflineBanner,
  OrderStatusBadge,
  OrderTimeline,
  PaymentPanel,
  RatingStars,
  errorMessage,
  isNotFound,
  statusHeadline,
} from '../../../src/components/customer';
import { isFinalStatus } from '../../../src/constants/orderStatus';
import { useCancelOrder, useOrder, useRateOrder } from '../../../src/hooks/customer/useOrders';
import { colors, fonts, spacing, typography } from '../../../src/theme';
import type { Order } from '../../../src/types/api';
import { formatDateTime, formatTime } from '../../../src/utils/formatDate';
import { formatPhone } from '../../../src/utils/phone';

function statusDetail(order: Order): string | null {
  const entry = order.statusHistory?.find((h) => h.status === order.status);
  const at = entry ? formatTime(entry.at) : null;
  const name = order.restaurant.name;
  switch (order.status) {
    case 'pending':
      return `Sent to ${name} at ${formatTime(order.createdAt)}. They'll accept it shortly.`;
    case 'accepted':
      return at ? `${name} accepted your order at ${at}.` : `${name} accepted your order.`;
    case 'preparing':
      return `${name} is cooking your order.`;
    case 'ready_for_pickup':
      return order.fulfillmentType === 'pickup' ? `Collect it from ${name}.` : 'Your order is ready to go out.';
    case 'out_for_delivery':
      return 'The restaurant has sent your order.';
    case 'completed':
      return order.completedAt ? `Completed ${formatDateTime(order.completedAt)}.` : null;
    default:
      return null;
  }
}

function RatingCard({ order }: { order: Order }) {
  const toast = useToast();
  const rate = useRateOrder(order.id);
  const [value, setValue] = useState(0);

  if (order.rating) {
    return (
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Your rating</Text>
        <RatingStars value={order.rating} size={28} />
        <Text style={styles.caption}>Thanks for rating {order.restaurant.name}.</Text>
      </Card>
    );
  }
  return (
    <Card style={styles.card}>
      <Text style={styles.cardTitle}>How was your order?</Text>
      <Text style={styles.caption}>Rate {order.restaurant.name}. You can rate each order once.</Text>
      <RatingStars value={value} onChange={setValue} disabled={rate.isPending} />
      <Button
        title="Submit rating"
        size="md"
        disabled={value === 0}
        loading={rate.isPending}
        onPress={() =>
          rate.mutate(value, {
            onSuccess: () => toast.success('Thanks for your rating!'),
            onError: (err) => toast.error(errorMessage(err)),
          })
        }
        testID="rating-submit"
      />
    </Card>
  );
}

export default function OrderTracking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const focused = useIsFocused();
  const toast = useToast();
  const query = useOrder(id, { poll: focused });
  const cancel = useCancelOrder(id ?? '');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reason, setReason] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const order = query.data;

  const header = <AppHeader title={order?.orderNumber ?? 'Order'} />;

  if (query.isPending) {
    return (
      <Screen header={header}>
        <LoadingState variant="detail" label="Loading order" />
      </Screen>
    );
  }
  if (!order) {
    return (
      <Screen header={header} contentContainerStyle={styles.center}>
        {isNotFound(query.error) ? (
          <EmptyState
            icon="receipt-outline"
            title="Order not found"
            actionLabel="See my orders"
            onAction={() => router.navigate('/(customer)/(tabs)/orders')}
          />
        ) : (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} retrying={query.isRefetching} />
        )}
      </Screen>
    );
  }

  const active = !isFinalStatus(order.status);
  const stopped = order.status === 'rejected' || order.status === 'cancelled';
  const detail = statusDetail(order);
  // A wallet payment the customer still has to make (or send again).
  const paymentStatus = order.payment?.status ?? order.paymentStatus;
  const paymentDue =
    active && order.paymentMethod !== 'cash' && (paymentStatus === 'pending' || paymentStatus === 'rejected');
  const paymentFirst = paymentDue || (active && paymentStatus === 'processing');
  const paymentCard = (
    <Card style={styles.card}>
      <Text style={styles.cardTitle}>{paymentDue ? 'Pay for your order' : 'Payment'}</Text>
      <PaymentPanel order={order} />
    </Card>
  );
  const count = order.items.reduce((n, i) => n + i.quantity, 0);

  const onRefresh = async () => {
    setRefreshing(true);
    await query.refetch().catch(() => {});
    setRefreshing(false);
  };

  const onCancel = () => {
    cancel.mutate(reason.trim() || undefined, {
      onSuccess: () => {
        setConfirmCancel(false);
        setReason('');
        toast.success('Order cancelled');
      },
      onError: (err) => {
        setConfirmCancel(false);
        if (err instanceof AppError && err.code === 'INVALID_STATUS_TRANSITION') {
          toast.error('The restaurant already accepted this order, so it can no longer be cancelled here. Please call them.');
          void query.refetch();
        } else toast.error(errorMessage(err));
      },
    });
  };

  return (
    <Screen
      scroll
      header={header}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
    >
      <OfflineBanner error={query.error} />

      {/* Status */}
      <Card style={styles.card}>
        <OrderStatusBadge status={order.status} />
        <Text style={styles.headline} accessibilityRole="header" accessibilityLiveRegion="polite">
          {statusHeadline(order.status, order.fulfillmentType)}
        </Text>
        {detail ? <Text style={styles.body}>{detail}</Text> : null}
        {active && order.estimatedReadyAt ? (
          <Banner
            tone="neutral"
            icon="time-outline"
            title={`Ready around ${formatTime(order.estimatedReadyAt)}`}
            message="Estimate from the restaurant"
            style={styles.eta}
          />
        ) : null}
        {stopped ? (
          <Banner
            tone="error"
            title={order.status === 'rejected' ? 'The restaurant rejected this order' : 'This order was cancelled'}
            message={(order.status === 'rejected' ? order.rejectionReason : order.cancellationReason) ?? 'No reason given.'}
            testID="tracking-reason"
          />
        ) : null}
      </Card>

      {/* Money still to send, or being approved, comes before everything else. */}
      {paymentFirst ? paymentCard : null}

      {/* Progress */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Progress</Text>
        <OrderTimeline order={order} />
      </Card>

      {/* Restaurant */}
      <Card style={styles.restaurantRow}>
        <Avatar name={order.restaurant.name} imageUrl={assetUrl(order.restaurant.logoUrl)} size={44} />
        <View style={styles.flex}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {order.restaurant.name}
          </Text>
          {order.restaurant.phone ? (
            <Text style={styles.caption} selectable>
              {formatPhone(order.restaurant.phone)}
            </Text>
          ) : null}
          {active ? <Text style={styles.caption}>Call to change your order</Text> : null}
        </View>
        {order.restaurant.phone ? (
          <IconButton
            icon="call-outline"
            color={colors.successText}
            background={colors.successSoft}
            onPress={() =>
              void Linking.openURL(`tel:${order.restaurant.phone}`).catch(() =>
                toast.error('Could not open the dialer. Use the restaurant number shown here.'),
              )
            }
            accessibilityLabel={`Call ${order.restaurant.name}, ${formatPhone(order.restaurant.phone)}`}
            testID="tracking-call"
          />
        ) : null}
      </Card>

      {/* Fulfilment */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{order.fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup'}</Text>
        {order.fulfillmentType === 'delivery' && order.deliveryAddress ? (
          <View>
            <Text style={styles.bodyStrong}>
              {order.deliveryAddress.label} · {order.deliveryAddress.district}
            </Text>
            <Text style={styles.caption}>
              {[order.deliveryAddress.street, order.deliveryAddress.landmark].filter(Boolean).join(', ')}
            </Text>
            {order.deliveryAddress.notes ? <Text style={styles.caption}>{order.deliveryAddress.notes}</Text> : null}
          </View>
        ) : (
          <Text style={styles.body}>
            {active ? `Collect your order from ${order.restaurant.name}.` : `Pickup from ${order.restaurant.name}`}
          </Text>
        )}
        <Text style={styles.caption}>
          Contact: {order.contact.name} · {formatPhone(order.contact.phone)}
        </Text>
      </Card>

      {/* Items */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>
          Items ({count})
        </Text>
        {order.items.map((item, i) => (
          <View key={`${item.menuItem}-${i}`} style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.body}>
                {item.quantity}× {item.name}
              </Text>
              {item.specialInstructions ? <Text style={styles.italic}>{item.specialInstructions}</Text> : null}
            </View>
            <PriceText cents={item.lineTotalCents} size="sm" />
          </View>
        ))}
        {order.customerNote ? <Text style={styles.caption}>Note: {order.customerNote}</Text> : null}
        <Divider spacing={spacing.xxs} />
        <View style={styles.row}>
          <Text style={styles.label}>Subtotal</Text>
          <PriceText cents={order.subtotalCents} />
        </View>
        {order.fulfillmentType === 'delivery' ? (
          <View style={styles.row}>
            <Text style={styles.label}>Delivery fee</Text>
            <PriceText cents={order.deliveryFeeCents} />
          </View>
        ) : null}
        <View style={styles.row}>
          <Text style={styles.total}>Total</Text>
          <PriceText cents={order.totalCents} size="lg" />
        </View>
      </Card>

      {paymentFirst ? null : paymentCard}

      {order.status === 'completed' ? <RatingCard order={order} /> : null}

      {order.status === 'pending' && order.paymentStatus !== 'processing' ? (
        <Button
          title="Cancel order"
          variant="outline"
          leftIcon="close-circle-outline"
          onPress={() => setConfirmCancel(true)}
          testID="tracking-cancel"
        />
      ) : null}

      <ConfirmDialog
        visible={confirmCancel}
        title="Cancel this order?"
        message="The restaurant hasn't accepted it yet, so you can still cancel."
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        tone="danger"
        loading={cancel.isPending}
        onConfirm={onCancel}
        onCancel={() => setConfirmCancel(false)}
        testID="cancel-dialog"
      >
        <TextArea
          label="Reason (optional)"
          placeholder="e.g. Ordered by mistake"
          value={reason}
          onChangeText={setReason}
          maxLength={300}
        />
      </ConfirmDialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center' },
  content: { gap: spacing.md },
  card: { gap: spacing.sm },
  flex: { flex: 1 },
  headline: { ...typography.h1, color: colors.charcoal },
  body: { ...typography.body, color: colors.charcoal },
  bodyStrong: { ...typography.bodyMedium, color: colors.charcoal },
  caption: { ...typography.caption, color: colors.textSecondary },
  italic: { ...typography.caption, color: colors.textSecondary, fontStyle: 'italic' },
  eta: { backgroundColor: colors.primarySoft },
  cardTitle: { ...typography.h3, color: colors.charcoal },
  restaurantRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  label: { ...typography.body, color: colors.textSecondary },
  total: { ...typography.h3, fontFamily: fonts.semibold, color: colors.charcoal },
});
