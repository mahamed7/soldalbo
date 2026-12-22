// C9 Cart (UI_UX_GUIDE §7): one section per restaurant, each with its CartItemRows (remove with
// Undo toast), "Add more items", note, min-order / closed / unavailable warnings, subtotal and its
// own checkout button, because each restaurant gets its own order. Only ticked dishes are ordered;
// the others stay in the cart.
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
import { MAX_NOTE_LENGTH, useCart, type CartBasketView } from '../../src/store/CartContext';
import { colors, fonts, spacing, typography } from '../../src/theme';
import { formatMoney } from '../../src/utils/formatMoney';

export default function Cart() {
  const cart = useCart();

  if (!cart.hydrated) {
    return (
      <Screen header={<AppHeader title="Your cart" />}>
        <LoadingState variant="list" count={3} label="Loading your cart" />
      </Screen>
    );
  }

  if (cart.isEmpty) {
    return (
      <Screen header={<AppHeader title="Your cart" />} contentContainerStyle={styles.center}>
        <EmptyState
          icon="bag-handle-outline"
          title="Your cart is empty"
          message="Find a restaurant and add something tasty."
          actionLabel="Browse restaurants"
          onAction={() => router.navigate('/(customer)/(tabs)/explore')}
          testID="cart-empty"
        />
      </Screen>
    );
  }

  const several = cart.baskets.length > 1;
  return (
    <Screen scroll header={<AppHeader title="Your cart" />} contentContainerStyle={styles.content}>
      {several ? (
        <Banner
          tone="info"
          title={`You're ordering from ${cart.baskets.length} restaurants`}
          message="Check out each restaurant separately. Each one prepares, delivers and charges for its own order."
          testID="cart-several"
        />
      ) : null}
      {cart.baskets.map((basket, i) => (
        <View key={basket.restaurant.id} style={styles.basket}>
          {i > 0 ? <Divider spacing={spacing.xs} /> : null}
          <BasketSection basket={basket} index={i} several={several} />
        </View>
      ))}
      <TextLink
        label="Order from another restaurant"
        leftIcon="add"
        onPress={() => router.navigate('/(customer)/(tabs)/explore')}
        style={styles.addMore}
        testID="cart-add-restaurant"
      />
    </Screen>
  );
}

/** One restaurant's dishes with its own note, warnings, total and checkout button. */
function BasketSection({ basket, index, several }: { basket: CartBasketView; index: number; several: boolean }) {
  const cart = useCart();
  const toast = useToast();
  const restaurantQuery = useRestaurant(basket.restaurant.id);
  const restaurant = restaurantQuery.data;
  const { id, name, logoUrl } = basket.restaurant;
  const testID = (part: string) => (index === 0 ? `cart-${part}` : `cart-${part}-${index}`);

  const minOrder = restaurant?.minOrderCents ?? 0;
  const nothingSelected = basket.selected.length === 0;
  const belowMin = !nothingSelected && basket.selectedCents < minOrder;
  const closed = restaurant ? !restaurant.isOpenNow : false;
  const blocked = nothingSelected || belowMin || closed || basket.hasUnavailable || !restaurant;

  const onRemove = (key: string) => {
    const removed = cart.removeLine(key);
    if (!removed) return;
    toast.show(`Removed ${removed.line.name}`, {
      action: { label: 'Undo', onPress: () => cart.restoreLine(removed) },
    });
  };

  return (
    <>
      <OfflineBanner error={restaurantQuery.error} />

      <View style={styles.restaurant}>
        <Avatar name={name} imageUrl={assetUrl(restaurant?.logoUrl ?? logoUrl)} size={48} />
        <View style={styles.flex}>
          <Text style={styles.restaurantName} numberOfLines={1} accessibilityRole="header">
            {name}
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

      {basket.lines.length > 1 ? (
        <Text style={styles.meta}>Tick what you want to order now. The rest stays in your cart.</Text>
      ) : null}
      <Card padding={spacing.md} style={styles.lines}>
        {basket.lines.map((line, i) => (
          <View key={line.key}>
            {i > 0 ? <Divider /> : null}
            <CartItemRow
              line={line}
              onChangeQuantity={(q) => cart.setQuantity(line.key, q)}
              onRemove={() => onRemove(line.key)}
              onSelect={
                basket.lines.length > 1 || line.skipped ? (on) => cart.setSelected(line.key, on) : undefined
              }
              testID={testID(`line-${i}`)}
            />
          </View>
        ))}
      </Card>

      <TextLink
        label="Add more items"
        leftIcon="add"
        onPress={() => router.navigate(`/(customer)/restaurant/${id}`)}
        accessibilityLabel={`Add more items from ${name}`}
        style={styles.addMore}
        testID={testID('add-more')}
      />

      <TextArea
        label={several ? `Note for ${name} (optional)` : 'Note for the restaurant (optional)'}
        placeholder="e.g. Please call when you arrive"
        value={basket.note}
        onChangeText={(note) => cart.setNote(id, note)}
        maxLength={MAX_NOTE_LENGTH}
        testID={testID('note')}
      />

      {basket.hasUnavailable ? (
        <Banner
          tone="error"
          title="Some items are no longer available"
          message="Remove or untick them to continue."
          testID={testID('unavailable')}
        />
      ) : null}
      {closed ? (
        <Banner
          tone="warning"
          title={`${name} is closed now`}
          message="You can check out when the restaurant opens."
          testID={testID('closed')}
        />
      ) : null}
      {nothingSelected ? (
        <Banner tone="info" message="Tick at least one dish to order." testID={testID('none-selected')} />
      ) : null}
      {belowMin ? (
        <Banner
          tone="warning"
          title={`Minimum order is ${formatMoney(minOrder)}`}
          message={`Add ${formatMoney(minOrder - basket.selectedCents)} more to continue.`}
          testID={testID('min-order')}
        />
      ) : null}
      {restaurantQuery.isError && !restaurant ? (
        <>
          <Banner tone="error" message={`We couldn't check ${name}. Try again before checking out.`} />
          <Button title="Try again" variant="outline" onPress={() => void restaurantQuery.refetch()} />
        </>
      ) : null}

      <Card style={styles.summary}>
        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Subtotal ({pluralize(basket.selectedCount, 'item')})</Text>
          <PriceText cents={basket.selectedCents} />
        </View>
        <Text style={styles.note}>
          Any delivery fee is added at checkout. The restaurant confirms prices when you place the order.
        </Text>
      </Card>

      <Button
        title={`${several ? 'Check out this order' : 'Continue to checkout'} · ${formatMoney(basket.selectedCents)}`}
        onPress={() => router.push({ pathname: '/(customer)/checkout', params: { restaurantId: id } })}
        disabled={blocked}
        accessibilityLabel={`Check out ${name}, ${formatMoney(basket.selectedCents)}`}
        accessibilityHint={blocked ? 'Fix the warnings above to continue' : undefined}
        testID={testID('checkout')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center' },
  content: { gap: spacing.md },
  basket: { gap: spacing.md },
  flex: { flex: 1 },
  restaurant: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  restaurantName: { ...typography.h3, color: colors.charcoal },
  meta: { ...typography.caption, color: colors.textSecondary },
  lines: { paddingVertical: spacing.xxs },
  addMore: { alignSelf: 'flex-start' },
  summary: { gap: spacing.xs },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  totalLabel: { ...typography.h3, fontFamily: fonts.semibold, color: colors.charcoal, flexShrink: 1 },
  note: { ...typography.caption, color: colors.textSecondary },
});
