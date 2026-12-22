/**
 * FoodRow — menu row (UI_UX_GUIDE §5): name, 2-line description and price on the left, 88 × 88
 * image on the right with a round `+` overlapping its corner. Unavailable items are at 50 %
 * opacity with an "Unavailable" label and no `+`.
 *
 * | Prop        | Type       | Default | Notes |
 * |-------------|------------|---------|-------|
 * | item        | MenuItem   | —       | |
 * | onPress     | () => void | —       | Opens the dish. |
 * | onAdd       | () => void | —       | Quick add (1, no instructions). Omit to hide the `+`. |
 * | addDisabled | boolean    | false   | e.g. restaurant closed: `+` shown but disabled. |
 * | testID      | string     | —       | The `+` gets `${testID}-add`. |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import type { MenuItem } from '../../types/api';
import { formatMoney } from '../../utils/formatMoney';
import { Badge, PriceText, hitSlopFor } from '../ui';
import { RemoteImage } from './RemoteImage';
import { Pressable } from '../ui/Pressable';

export interface FoodRowProps {
  item: MenuItem;
  onPress: () => void;
  onAdd?: () => void;
  addDisabled?: boolean;
  testID?: string;
}

const IMAGE = 88;
const PLUS = 32;

export function FoodRow({ item, onPress, onAdd, addDisabled = false, testID }: FoodRowProps) {
  const unavailable = !item.isAvailable;
  return (
    <View style={[styles.row, unavailable && styles.unavailable]} testID={testID}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${formatMoney(item.priceCents)}${unavailable ? ', unavailable' : ''}`}
        accessibilityHint="Opens the dish"
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
          </Text>
          {item.description ? (
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
          <View style={styles.priceRow}>
            <PriceText cents={item.priceCents} compareAtCents={item.compareAtPriceCents} />
            {unavailable ? <Badge label="Unavailable" dot={false} /> : null}
          </View>
        </View>
        <RemoteImage uri={item.imageUrl} label={item.name} style={styles.image} />
      </Pressable>
      {onAdd && !unavailable ? (
        <Pressable
          onPress={onAdd}
          disabled={addDisabled}
          hitSlop={hitSlopFor(PLUS)}
          accessibilityRole="button"
          accessibilityLabel={`Add ${item.name} to cart`}
          accessibilityState={{ disabled: addDisabled }}
          testID={testID ? `${testID}-add` : undefined}
          style={({ pressed }) => [
            styles.plus,
            pressed && styles.plusPressed,
            addDisabled && styles.plusDisabled,
          ]}
        >
          <Ionicons name="add" size={20} color={colors.white} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: spacing.sm },
  unavailable: { opacity: 0.5 },
  main: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  pressed: { opacity: 0.8 },
  text: { flex: 1, gap: spacing.xxs },
  name: { ...typography.bodyMedium, color: colors.charcoal },
  description: { ...typography.caption, color: colors.textSecondary },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  image: { width: IMAGE, height: IMAGE, borderRadius: radius.md },
  plus: {
    position: 'absolute',
    right: -spacing.xxs,
    // Overlaps the bottom-right corner of the image.
    top: spacing.sm + IMAGE - PLUS + spacing.xxs,
    width: PLUS,
    height: PLUS,
    borderRadius: PLUS / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  plusPressed: { backgroundColor: colors.primaryPressed },
  plusDisabled: { opacity: 0.4 },
});
