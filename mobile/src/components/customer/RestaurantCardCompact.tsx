/**
 * RestaurantCardCompact — 240 dp wide card for the Featured carousel (UI_UX_GUIDE §5).
 *
 * | Prop       | Type              | Default | Notes |
 * |------------|-------------------|---------|-------|
 * | restaurant | RestaurantSummary | —       | |
 * | onPress    | () => void        | —       | |
 * | width      | number            | 240     | |
 * | testID     | string            | —       | |
 */
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../../theme';
import type { RestaurantSummary } from '../../types/api';
import { Card } from '../ui';
import { RemoteImage } from './RemoteImage';
import { OpenBadge, RestaurantMeta, cuisineLine, restaurantA11yLabel } from './RestaurantCard';

export interface RestaurantCardCompactProps {
  restaurant: RestaurantSummary;
  onPress: () => void;
  width?: number;
  testID?: string;
}

export function RestaurantCardCompact({ restaurant, onPress, width = 240, testID }: RestaurantCardCompactProps) {
  return (
    <Card
      padding={0}
      onPress={onPress}
      accessibilityLabel={restaurantA11yLabel(restaurant)}
      style={[styles.card, { width }]}
      testID={testID}
    >
      <View>
        <RemoteImage
          uri={restaurant.coverImageUrl}
          label={[...restaurant.cuisines, restaurant.name].join(' ')}
          dimmed={!restaurant.isOpenNow}
          style={styles.cover}
        />
        <OpenBadge open={restaurant.isOpenNow} style={styles.badge} />
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {restaurant.name}
        </Text>
        <Text style={styles.cuisines} numberOfLines={1}>
          {cuisineLine(restaurant)}
        </Text>
        <RestaurantMeta restaurant={restaurant} showFulfillment={false} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  cover: { width: '100%', aspectRatio: 16 / 9 },
  badge: { position: 'absolute', top: spacing.xs, left: spacing.xs },
  body: { padding: spacing.sm, gap: 2 },
  name: { ...typography.bodyMedium, color: colors.charcoal },
  cuisines: { ...typography.caption, color: colors.textSecondary },
});
