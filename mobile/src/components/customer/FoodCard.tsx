/**
 * FoodCard — 160 dp vertical dish card for Popular meals (UI_UX_GUIDE §5): 1:1 image, offer badge
 * ("-20 %"), name (2 lines), restaurant name, price and a round `+`. The whole card is one button
 * that opens the dish (where quantity, instructions and the open/closed check live).
 *
 * | Prop    | Type       | Default | Notes |
 * |---------|------------|---------|-------|
 * | item    | MenuItem   | —       | `restaurantName` is shown when present. |
 * | onPress | () => void | —       | |
 * | width   | number     | 160     | |
 * | testID  | string     | —       | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import type { MenuItem } from '../../types/api';
import { formatMoney } from '../../utils/formatMoney';
import { Badge, Card, PriceText } from '../ui';
import { RemoteImage } from './RemoteImage';

export interface FoodCardProps {
  item: MenuItem;
  onPress: () => void;
  width?: number;
  testID?: string;
}

/** "-20 %" when the item has a higher compare-at price, else null. Integer maths only. */
export function discountLabel(priceCents: number, compareAtCents?: number): string | null {
  if (!compareAtCents || compareAtCents <= priceCents) return null;
  const pct = Math.round(((compareAtCents - priceCents) * 100) / compareAtCents);
  return pct > 0 ? `-${pct} %` : null;
}

export function FoodCard({ item, onPress, width = 160, testID }: FoodCardProps) {
  const discount = discountLabel(item.priceCents, item.compareAtPriceCents);
  const label = [
    item.name,
    item.restaurantName,
    formatMoney(item.priceCents),
    discount ? `offer ${discount.replace('-', 'minus ')}` : '',
    item.isAvailable ? '' : 'unavailable',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Card
      padding={spacing.xs}
      onPress={onPress}
      accessibilityLabel={label}
      style={[styles.card, { width }, !item.isAvailable && styles.unavailable]}
      testID={testID}
    >
      <View>
        <RemoteImage uri={item.imageUrl} icon="fast-food-outline" style={styles.image} />
        {discount ? <Badge label={discount} color="primaryText" soft="primarySoft" dot={false} style={styles.badge} /> : null}
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>
        {item.restaurantName ? (
          <Text style={styles.restaurant} numberOfLines={1}>
            {item.restaurantName}
          </Text>
        ) : null}
        <View style={styles.footer}>
          <PriceText cents={item.priceCents} compareAtCents={item.compareAtPriceCents} style={styles.price} />
          {item.isAvailable ? (
            <View style={styles.plus}>
              <Ionicons name="add" size={20} color={colors.white} />
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {},
  unavailable: { opacity: 0.5 },
  image: { width: '100%', aspectRatio: 1, borderRadius: radius.md },
  badge: { position: 'absolute', top: spacing.xs, left: spacing.xs },
  body: { paddingHorizontal: spacing.xxs, paddingTop: spacing.xs, gap: 2, flexGrow: 1 },
  name: { ...typography.bodyMedium, color: colors.charcoal },
  restaurant: { ...typography.caption, color: colors.textSecondary },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
    paddingTop: spacing.xxs,
  },
  price: { flexShrink: 1 },
  plus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
