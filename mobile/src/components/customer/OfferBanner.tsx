/**
 * OfferBanner — orange "Special offer" card for the Home carousel (C5): dish name, "now $3.00"
 * with the struck original price, restaurant name and the dish image on the right.
 *
 * | Prop    | Type       | Default | Notes |
 * |---------|------------|---------|-------|
 * | item    | MenuItem   | —       | From GET /menu-items/offers (has restaurantName). |
 * | onPress | () => void | —       | |
 * | width   | number     | —       | Card width (the carousel passes ~85 % of the screen). |
 * | testID  | string     | —       | |
 */
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing, typography } from '../../theme';
import type { MenuItem } from '../../types/api';
import { formatMoney } from '../../utils/formatMoney';
import { RemoteImage } from './RemoteImage';
import { Pressable } from '../ui/Pressable';

export interface OfferBannerProps {
  item: MenuItem;
  onPress: () => void;
  width?: number;
  testID?: string;
}

export function OfferBanner({ item, onPress, width, testID }: OfferBannerProps) {
  const hasCompare = item.compareAtPriceCents !== undefined && item.compareAtPriceCents > item.priceCents;
  const label = [
    'Special offer',
    item.name,
    `now ${formatMoney(item.priceCents)}`,
    hasCompare ? `was ${formatMoney(item.compareAtPriceCents!)}` : '',
    item.restaurantName ?? '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={({ pressed }) => [styles.card, width ? { width } : null, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>Special offer</Text>
        </View>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>now {formatMoney(item.priceCents)}</Text>
          {hasCompare ? <Text style={styles.compare}>{formatMoney(item.compareAtPriceCents!)}</Text> : null}
        </View>
        {item.restaurantName ? (
          <Text style={styles.restaurant} numberOfLines={1}>
            {item.restaurantName}
          </Text>
        ) : null}
      </View>
      <RemoteImage uri={item.imageUrl} label={item.name} style={styles.image} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    minHeight: 148,
  },
  pressed: { backgroundColor: colors.primaryPressed },
  text: { flex: 1, gap: spacing.xxs },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  tagText: { ...typography.label, color: colors.primaryText },
  name: { ...typography.h3, color: colors.white },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs, flexWrap: 'wrap' },
  price: { ...typography.price, fontFamily: fonts.bold, color: colors.white },
  compare: { ...typography.caption, color: colors.white, textDecorationLine: 'line-through', opacity: 0.85 },
  restaurant: { ...typography.caption, color: colors.white },
  image: { width: 88, height: 88, borderRadius: radius.md },
});
