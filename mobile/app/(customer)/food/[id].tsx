// C8 Food details (UI_UX_GUIDE §7): 1:1 hero image, sheet with name, restaurant link, description,
// price (offer shows the struck original), prep time, special instructions (≤ 200), sticky
// QuantityStepper + "Add to cart · $10.00". Another restaurant's cart → "Start a new cart?" (C8b).
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Badge,
  Banner,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  PriceText,
  QuantityStepper,
  Screen,
  TextArea,
  TextLink,
  goBackOrHome,
} from '../../../src/components/ui';
import { OfflineBanner, RemoteImage, isNotFound, prepRange } from '../../../src/components/customer';
import { useAddToCart } from '../../../src/hooks/customer/useAddToCart';
import { useMenuItem } from '../../../src/hooks/customer/useCatalog';
import { MAX_INSTRUCTIONS_LENGTH, MAX_LINE_QUANTITY } from '../../../src/store/CartContext';
import { colors, layout, radius, spacing, typography } from '../../../src/theme';
import { formatMoney } from '../../../src/utils/formatMoney';

function BackButton({ top }: { top: number }) {
  return (
    <View style={[styles.back, { top }]}>
      <IconButton
        icon="chevron-back"
        onPress={goBackOrHome}
        accessibilityLabel="Go back"
        background={colors.surface}
        testID="food-back"
      />
    </View>
  );
}

export default function FoodDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const query = useMenuItem(id);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState('');
  // Lift toasts above the sticky footer.
  const { add, dialog } = useAddToCart({ toastOffset: 88 });

  const item = query.data;

  if (query.isPending) {
    return (
      <Screen edges={['left', 'right', 'bottom']} padded={false}>
        <LoadingState variant="detail" label="Loading dish" style={styles.loading} />
        <BackButton top={insets.top + spacing.xs} />
      </Screen>
    );
  }

  if (!item) {
    return (
      <Screen edges={['left', 'right', 'bottom']} contentContainerStyle={styles.center}>
        {isNotFound(query.error) ? (
          <EmptyState
            icon="fast-food-outline"
            title="This dish isn't available"
            message="It may have been removed from the menu."
            actionLabel="Back to home"
            onAction={() => router.replace('/(customer)/(tabs)/home')}
          />
        ) : (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} retrying={query.isRefetching} />
        )}
        <BackButton top={insets.top + spacing.xs} />
      </Screen>
    );
  }

  const restaurant = item.restaurant;
  const open = restaurant.isOpenNow;
  const canAdd = item.isAvailable && open;
  const total = item.priceCents * quantity;

  const onAdd = () => {
    add(
      {
        restaurant: { id: restaurant.id, name: restaurant.name, logoUrl: restaurant.logoUrl },
        item: { id: item.id, name: item.name, imageUrl: item.imageUrl, priceCents: item.priceCents },
        quantity,
        specialInstructions: instructions,
      },
      () => goBackOrHome(),
    );
  };

  const footer = (
    <View style={styles.footer}>
      <QuantityStepper
        value={quantity}
        onChange={setQuantity}
        max={MAX_LINE_QUANTITY}
        disabled={!canAdd}
        itemName={item.name}
        testID="food-qty"
      />
      <Button
        title={
          !item.isAvailable ? 'Unavailable' : !open ? 'Closed now' : `Add to cart · ${formatMoney(total)}`
        }
        onPress={onAdd}
        disabled={!canAdd}
        style={styles.addButton}
        fullWidth={false}
        testID="food-add"
      />
    </View>
  );

  return (
    <Screen edges={['left', 'right', 'bottom']} padded={false} scroll footer={footer}>
      <RemoteImage
        uri={item.imageUrl}
        label={item.name}
        iconSize={48}
        style={[styles.hero, !item.imageUrl && styles.heroEmpty]}
        accessibilityLabel={`Photo of ${item.name}`}
      />
      <View style={styles.sheet}>
        <OfflineBanner error={query.error} />
        <Text style={styles.name} accessibilityRole="header">
          {item.name}
        </Text>
        <TextLink
          label={restaurant.name}
          leftIcon="storefront-outline"
          onPress={() => router.push(`/(customer)/restaurant/${restaurant.id}`)}
          style={styles.restaurantLink}
          testID="food-restaurant"
        />
        {item.description ? <Text style={styles.description}>{item.description}</Text> : null}
        <View style={styles.priceRow}>
          <PriceText cents={item.priceCents} compareAtCents={item.compareAtPriceCents} size="lg" />
          <Badge label={`Ready in ${prepRange(restaurant.avgPrepMinutes)}`} icon="time-outline" />
        </View>

        {!item.isAvailable ? (
          <Banner tone="neutral" title="Unavailable" message="This dish can't be ordered right now." />
        ) : !open ? (
          <Banner
            tone="warning"
            title={`${restaurant.name} is closed`}
            message="You can add it to your cart when the restaurant opens."
            testID="food-closed"
          />
        ) : null}

        <View style={styles.divider} />
        <TextArea
          label="Special instructions (optional)"
          placeholder="e.g. Extra banana, please"
          value={instructions}
          onChangeText={setInstructions}
          maxLength={MAX_INSTRUCTIONS_LENGTH}
          disabled={!canAdd}
          testID="food-instructions"
        />
      </View>
      <BackButton top={insets.top + spacing.xs} />
      {dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { padding: layout.screenPadding, paddingTop: 0 },
  center: { justifyContent: 'center' },
  back: { position: 'absolute', left: spacing.sm },
  // No photo yet: a shorter banner, so the dish details start higher.
  heroEmpty: { aspectRatio: 1.6 },
  hero: { width: '100%', aspectRatio: 1, maxHeight: 420 },
  sheet: {
    marginTop: -spacing.xl,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.background,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  name: { ...typography.h1, color: colors.charcoal },
  restaurantLink: { alignSelf: 'flex-start' },
  description: { ...typography.body, color: colors.textSecondary },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  addButton: { flex: 1 },
});
