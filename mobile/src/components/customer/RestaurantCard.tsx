/**
 * RestaurantCard — full-width restaurant card (UI_UX_GUIDE §5): 16:9 cover with Open/Closed badge,
 * 40 dp logo overlapping the cover, name, cuisines · district, meta row (rating · prep time ·
 * pickup/delivery icons). Closed restaurants get a washed-out cover but stay tappable (browse only).
 *
 * | Prop       | Type              | Default | Notes |
 * |------------|-------------------|---------|-------|
 * | restaurant | RestaurantSummary | —       | |
 * | onPress    | () => void        | —       | |
 * | style      | StyleProp<ViewStyle> | —    | |
 * | testID     | string            | —       | |
 *
 * Also exports RestaurantMeta (rating · time · fulfilment icons), used by the compact card.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { assetUrl } from '../../api/client';
import { cuisineLabel } from '../../constants/cuisines';
import { colors, spacing, typography } from '../../theme';
import type { RestaurantSummary } from '../../types/api';
import { Avatar, Badge, Card } from '../ui';
import { prepRange } from './display';
import { RemoteImage } from './RemoteImage';

export interface RestaurantCardProps {
  restaurant: RestaurantSummary;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function ratingText(r: RestaurantSummary['rating']) {
  return r.count > 0 ? `${r.average.toFixed(1)} (${r.count})` : 'New';
}

export function RestaurantMeta({
  restaurant,
  showFulfillment = true,
}: {
  restaurant: RestaurantSummary;
  showFulfillment?: boolean;
}) {
  return (
    <View style={styles.meta}>
      <Ionicons name="star" size={14} color={colors.warning} />
      <Text style={styles.metaText}>{ratingText(restaurant.rating)}</Text>
      <Text style={styles.dot}>·</Text>
      <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
      <Text style={styles.metaText}>{prepRange(restaurant.avgPrepMinutes)}</Text>
      {showFulfillment && restaurant.pickupEnabled ? (
        <Ionicons name="bag-handle-outline" size={16} color={colors.textSecondary} style={styles.icon} />
      ) : null}
      {showFulfillment && restaurant.deliveryEnabled ? (
        <Ionicons name="bicycle-outline" size={16} color={colors.textSecondary} style={styles.icon} />
      ) : null}
    </View>
  );
}

export function cuisineLine(r: RestaurantSummary) {
  const parts = r.cuisines.map(cuisineLabel);
  if (r.address?.district) parts.push(r.address.district);
  return parts.join(' · ');
}

export function restaurantA11yLabel(r: RestaurantSummary) {
  const services = [r.pickupEnabled && 'pickup', r.deliveryEnabled && 'delivery'].filter(Boolean).join(' and ');
  return [
    r.name,
    r.isOpenNow ? 'Open' : 'Closed',
    cuisineLine(r),
    r.rating.count > 0 ? `rated ${r.rating.average.toFixed(1)} from ${r.rating.count} reviews` : 'new',
    `ready in ${prepRange(r.avgPrepMinutes)}`,
    services ? `offers ${services}` : '',
  ]
    .filter(Boolean)
    .join(', ');
}

export function OpenBadge({ open, style }: { open: boolean; style?: StyleProp<ViewStyle> }) {
  return open ? (
    <Badge label="Open" color="successText" soft="successSoft" style={style} />
  ) : (
    <Badge label="Closed" color="errorText" soft="errorSoft" style={style} />
  );
}

export function RestaurantCard({ restaurant, onPress, style, testID }: RestaurantCardProps) {
  return (
    <Card
      padding={0}
      onPress={onPress}
      accessibilityLabel={restaurantA11yLabel(restaurant)}
      style={[styles.card, style]}
      testID={testID}
    >
      <View>
        <RemoteImage
          uri={restaurant.coverImageUrl}
          label={[...restaurant.cuisines, restaurant.name].join(' ')}
          dimmed={!restaurant.isOpenNow}
          iconSize={36}
          style={styles.cover}
        />
        <OpenBadge open={restaurant.isOpenNow} style={styles.badge} />
        <View style={styles.logo}>
          <Avatar name={restaurant.name} imageUrl={assetUrl(restaurant.logoUrl)} size={40} />
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {restaurant.name}
        </Text>
        <Text style={styles.cuisines} numberOfLines={1}>
          {cuisineLine(restaurant)}
        </Text>
        <RestaurantMeta restaurant={restaurant} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  cover: { width: '100%', aspectRatio: 2 },
  badge: { position: 'absolute', top: spacing.sm, left: spacing.sm },
  logo: {
    position: 'absolute',
    left: spacing.md,
    bottom: -20,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
  },
  body: { paddingHorizontal: spacing.md, paddingTop: spacing.xl, paddingBottom: spacing.md, gap: 2 },
  name: { ...typography.h3, color: colors.charcoal },
  cuisines: { ...typography.caption, color: colors.textSecondary },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xxs, marginTop: spacing.xxs },
  metaText: { ...typography.caption, color: colors.charcoal },
  dot: { ...typography.caption, color: colors.textMuted },
  icon: { marginLeft: spacing.xs },
});
