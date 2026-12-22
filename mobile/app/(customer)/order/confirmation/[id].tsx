// C11 Order confirmation (UI_UX_GUIDE §7): success check, "Order placed!", order number,
// restaurant and estimate; payment card (ZAAD/eDahab: send the exact total to the merchant number
// from the API, then submit the transaction reference; cash: pay on pickup/delivery). The app
// never says "paid" unless payment.status === 'confirmed'. Track order / Back to Explore.
import { useEffect, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native';
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  Screen,
} from '../../../../src/components/ui';
import { OfflineBanner, PaymentPanel, pluralize } from '../../../../src/components/customer';
import { useOrder } from '../../../../src/hooks/customer/useOrders';
import { useCart } from '../../../../src/store/CartContext';
import { colors, fonts, spacing, typography } from '../../../../src/theme';
import { formatTime } from '../../../../src/utils/formatDate';

function SuccessCheck() {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled || reduce) return;
        scale.setValue(0.6);
        Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
      });
    return () => {
      cancelled = true;
    };
  }, [scale]);
  return (
    <View style={styles.halo}>
      <Animated.View style={[styles.check, { transform: [{ scale }] }]}>
        <Ionicons name="checkmark" size={36} color={colors.white} />
      </Animated.View>
    </View>
  );
}

function goExplore() {
  if (router.canDismiss()) router.dismissAll();
  else router.replace('/(customer)/(tabs)/explore');
}

export default function OrderConfirmation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useOrder(id);
  const cart = useCart();
  const order = query.data;
  const track = () => router.replace(`/(customer)/order/${id}`);

  if (query.isPending) {
    return (
      <Screen>
        <LoadingState variant="detail" label="Loading your order" />
      </Screen>
    );
  }
  if (!order) {
    return (
      <Screen contentContainerStyle={styles.center}>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} retrying={query.isRefetching} />
        <Button title="Back to Explore" variant="ghost" onPress={goExplore} />
      </Screen>
    );
  }

  const eta = order.estimatedReadyAt
    ? `ready around ${formatTime(order.estimatedReadyAt)}`
    : 'waiting for the restaurant to accept';

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <OfflineBanner error={query.error} />
      <View style={styles.hero} accessible accessibilityRole="header" accessibilityLabel={`Order placed. Order ${order.orderNumber}`}>
        <SuccessCheck />
        <Text style={styles.title}>Order placed!</Text>
        <Text style={styles.number}>
          Order <Text style={styles.strong}>{order.orderNumber}</Text>
        </Text>
        <Text style={styles.meta}>
          {order.restaurant.name} · {eta}
        </Text>
      </View>

      <Card highlight={order.payment?.status === 'pending' && order.paymentMethod !== 'cash' ? 'warning' : undefined}>
        <PaymentPanel order={order} onLater={track} />
      </Card>

      <View style={styles.actions}>
        <Button title="Track order" variant={order.paymentMethod === 'cash' ? 'primary' : 'outline'} onPress={track} testID="confirmation-track" />
        {cart.isEmpty ? null : (
          <Button
            title={`Back to your cart · ${pluralize(cart.itemCount, 'item')} left`}
            variant="outline"
            onPress={() => router.push('/(customer)/cart')}
            testID="confirmation-cart"
          />
        )}
        <Button title="Back to Explore" variant="ghost" onPress={goExplore} testID="confirmation-home" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center', gap: spacing.md },
  content: { gap: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.xxs, paddingTop: spacing.lg },
  halo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  check: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.display, color: colors.charcoal, textAlign: 'center' },
  number: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  strong: { fontFamily: fonts.semibold, color: colors.charcoal },
  meta: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  actions: { gap: spacing.xs },
});
