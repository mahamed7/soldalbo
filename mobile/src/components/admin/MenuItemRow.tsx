/**
 * MenuItemRow — A5 row: 64 image (placeholder when empty), name, price (offer style when an
 * original price is set), availability Switch, tap row to edit.
 *
 * | Prop                 | Type                        | Default | Notes |
 * |----------------------|-----------------------------|---------|-------|
 * | item                 | MenuItem                    | —       | |
 * | onPress              | () => void                  | —       | Opens Edit item. |
 * | onToggleAvailability | (next: boolean) => void     | —       | |
 * | testID               | string                      | —       | Switch gets `${testID}-switch`. |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { MenuItem } from '../../types/api';
import { colors, layout, spacing, typography } from '../../theme';
import { PriceText } from '../ui';
import { RemoteImage } from './RemoteImage';

export interface MenuItemRowProps {
  item: MenuItem;
  onPress: () => void;
  onToggleAvailability: (next: boolean) => void;
  testID?: string;
}

export function MenuItemRow({ item, onPress, onToggleAvailability, testID }: MenuItemRowProps) {
  return (
    <View style={styles.row} testID={testID}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.name}`}
        accessibilityHint={item.isAvailable ? 'Available' : 'Unavailable'}
      >
        <RemoteImage uri={item.imageUrl} size={64} style={!item.isAvailable && styles.dim} />
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
          </Text>
          <PriceText cents={item.priceCents} compareAtCents={item.compareAtPriceCents} size="sm" />
          {!item.isAvailable ? <Text style={styles.unavailable}>Unavailable</Text> : null}
        </View>
        <Ionicons name="create-outline" size={20} color={colors.textSecondary} />
      </Pressable>
      <Switch
        value={item.isAvailable}
        onValueChange={onToggleAvailability}
        trackColor={{ false: colors.border, true: colors.success }}
        thumbColor={colors.white}
        accessibilityLabel={`${item.name} available`}
        style={styles.switch}
        testID={testID ? `${testID}-switch` : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    minHeight: 80,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    minHeight: layout.minTouch,
  },
  pressed: { opacity: 0.7 },
  dim: { opacity: 0.5 },
  text: { flex: 1, gap: 2 },
  name: { ...typography.bodyMedium, color: colors.charcoal },
  unavailable: { ...typography.label, color: colors.textSecondary },
  switch: { minHeight: layout.minTouch },
});
