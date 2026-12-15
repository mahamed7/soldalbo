// C9 Cart (UI_UX_GUIDE §7): restaurant header, CartItemRows (remove with Undo toast), "Add more
// items", note for the restaurant, summary (subtotal, delivery fee "Calculated at checkout",
// total so far), min-order / closed / unavailable warnings, Continue to checkout.
// Prices here are display-only: the server reprices when the order is placed.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '../../src/api/client';
import {
  AppHeader,
  Avatar,
  Banner,
  Button,
  Card,
  Divider,
  EmptyState,
  LoadingState,
  PriceText,
  Screen,
  TextArea,
  TextLink,
  useToast,
} from '../../src/components/ui';
import { CartItemRow, OfflineBanner, pluralize, prepRange } from '../../src/components/customer';
import { useRestaurant } from '../../src/hooks/customer/useCatalog';
import { MAX_NOTE_LENGTH, useCart } from '../../src/store/CartContext';
import { colors, fonts, spacing, typography } from '../../src/theme';
import { formatMoney } from '../../src/utils/formatMoney';

const FOOTER_TOAST_OFFSET = 88;

export default function Cart() {
  const cart = useCart();
  const toast = useToast();
  const restaurantQuery = useRestaurant(cart.restaurant?.id);
  const restaurant = restaurantQuery.data;

  if (!cart.hydrated) {
    return (
      <Screen header={<AppHeader title="Your cart" />}>
        <LoadingState variant="list" count={3} label="Loading your cart" />
      </Screen>
    );
  }

  if (cart.isEmpty || !cart.restaurant) {
    return (
      <Screen header={<AppHeader title="Your cart" />} contentContainerStyle={styles.center}>
        <EmptyState
          icon="bag-handle-outline"
          title="Your cart is empty"
          message="Find a restaurant and add something tasty."
          actionLabel="Browse restaurants"
          onAction={() => router.navigate('/(customer)/(tabs)/home')}
          testID="cart-empty"
        />
      </Screen>
    );
  }

  const cartRestaurant = cart.restaurant;
  const minOrder = restaurant?.minOrderCents ?? 0;
  const belowMin = cart.subtotalCents < minOrder;
  const closed = restaurant ? !restaurant.isOpenNow : false;
  const blocked = belowMin || closed || cart.hasUnavailable || !restaurant;

  const onRemove = (key: string) => {
    const removed = cart.removeLine(key);
    if (!removed) return;
    toast.show(`Removed ${removed.line.name}`, {
      action: { label: 'Undo', onPress: () => cart.restoreLine(removed) },
      bottomOffset: FOOTER_TOAST_OFFSET,
    });
  };

  const footer = (
    <Button
      title={`Continue to checkout · ${formatMoney(cart.subtotalCents)}`}
      onPress={() => router.push('/(customer)/checkout')}
      disabled={blocked}
      accessibilityHint={blocked ? 'Fix the warnings above to continue' : undefined}
      testID="cart-checkout"
    />
  );

  return (
    <Screen scroll header={<AppHeader title="Your cart" />} footer={footer} contentContainerStyle={styles.content}>
      <OfflineBanner error={restaurantQuery.error} />

      <View style={styles.restaurant}>
        <Avatar name={cartRestaurant.name} imageUrl={assetUrl(restaurant?.logoUrl ?? cartRestaurant.logoUrl)} size={48} />
        <View style={styles.flex}>
          <Text style={styles.restaurantName} numberOfLines={1}>
            {cartRestaurant.name}
          </Text>
          {restaurant ? (
            <Text style={styles.meta} numberOfLines={1}>
              {[restaurant.isOpenNow ? 'Open' : 'Closed', prepRange(restaurant.avgPrepMinutes), restaurant.address?.district]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ) : null}
        </View>
      </View>

      <Card padding={spacing.md} style={styles.lines}>
        {cart.lines.map((line, i) => (
          <View key={line.key}>
            {i > 0 ? <Divider /> : null}
            <CartItemRow
              line={line}
              onChangeQuantity={(q) => cart.setQuantity(line.key, q)}
              onRemove={() => onRemove(line.key)}
              testID={`cart-line-${i}`}
            />
          </View>
        ))}
      </Card>

      <TextLink
        label="Add more items"
        leftIcon="add"
        onPress={() => router.navigate(`/(customer)/restaurant/${cartRestaurant.id}`)}
        style={styles.addMore}
        testID="cart-add-more"
      />

      <TextArea
        label="Note for the restaurant (optional)"
        placeholder="e.g. Please call when you arrive"
        value={cart.note}
        onChangeText={cart.setNote}
        maxLength={MAX_NOTE_LENGTH}
        testID="cart-note"
      />

      {cart.hasUnavailable ? (
        <Banner
          tone="error"
          title="Some items are no longer available"
          message="Remove them to continue."
          testID="cart-unavailable"
        />
      ) : null}
      {closed ? (
        <Banner
          tone="warning"
          title={`${cartRestaurant.name} is closed now`}
          message="You can check out when the restaurant opens."
          testID="cart-closed"
        />
      ) : null}
      {belowMin ? (
        <Banner
          tone="warning"
          title={`Minimum order is ${formatMoney(minOrder)}`}
          message={`Add ${formatMoney(minOrder - cart.subtotalCents)} more to continue.`}
          testID="cart-min-order"
        />
      ) : null}
      {restaurantQuery.isError && !restaurant ? (
        <Banner
          tone="error"
          message="We couldn't check the restaurant. Tap Try again below before checking out."
        />
      ) : null}

      <Card style={styles.summary}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal ({pluralize(cart.itemCount, 'item')})</Text>
          <PriceText cents={cart.subtotalCents} />
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Delivery fee</Text>
          <Text style={styles.summaryMuted}>Calculated at checkout</Text>
        </View>
        <Divider spacing={spacing.xxs} />
        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Total so far</Text>
          <PriceText cents={cart.subtotalCents} />
        </View>
        <Text style={styles.note}>Prices are confirmed by the restaurant when you place the order.</Text>
      </Card>
      {restaurantQuery.isError && !restaurant ? (
        <Button title="Try again" variant="outline" onPress={() => void restaurantQuery.refetch()} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center' },
  content: { gap: spacing.md },
  flex: { flex: 1 },
  restaurant: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  restaurantName: { ...typography.h3, color: colors.charcoal },
  meta: { ...typography.caption, color: colors.textSecondary },
  lines: { paddingVertical: spacing.xxs },
  addMore: { alignSelf: 'flex-start' },
  summary: { gap: spacing.xs },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  summaryLabel: { ...typography.body, color: colors.textSecondary, flexShrink: 1 },
  summaryMuted: { ...typography.caption, color: colors.textSecondary },
  totalLabel: { ...typography.h3, fontFamily: fonts.semibold, color: colors.charcoal },
  note: { ...typography.caption, color: colors.textSecondary },
});
