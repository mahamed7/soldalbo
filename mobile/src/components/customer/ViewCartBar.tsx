/**
 * ViewCartBar — floating charcoal bar "3 items · $11.50 · View cart" (UI_UX_GUIDE §7). Renders
 * nothing while the cart is empty. Place it absolutely at the bottom of the screen.
 *
 * | Prop   | Type                 | Default | Notes |
 * |--------|----------------------|---------|-------|
 * | style  | StyleProp<ViewStyle> | —       | Position (e.g. { position: 'absolute', left: 20, right: 20, bottom: 12 }). |
 * | testID | string               | 'view-cart-bar' | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useCart } from '../../store/CartContext';
import { colors, radius, shadows, spacing, typography } from '../../theme';
import { formatMoney } from '../../utils/formatMoney';
import { pluralize } from './display';
import { Pressable } from '../ui/Pressable';

export const VIEW_CART_BAR_HEIGHT = 56;

export function ViewCartBar({ style, testID = 'view-cart-bar' }: { style?: StyleProp<ViewStyle>; testID?: string }) {
  const { isEmpty, itemCount, subtotalCents } = useCart();
  if (isEmpty) return null;
  const summary = `${pluralize(itemCount, 'item')} · ${formatMoney(subtotalCents)}`;
  return (
    <Pressable
      onPress={() => router.push('/(customer)/cart')}
      accessibilityRole="button"
      accessibilityLabel={`View cart, ${pluralize(itemCount, 'item')}, ${formatMoney(subtotalCents)}`}
      testID={testID}
      style={({ pressed }) => [styles.bar, pressed && styles.pressed, style]}
    >
      <View style={styles.left}>
        <Ionicons name="bag-handle-outline" size={20} color={colors.white} />
        <Text style={styles.summary} numberOfLines={1}>
          {summary}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.action}>View cart</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.white} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: VIEW_CART_BAR_HEIGHT,
    borderRadius: radius.md,
    backgroundColor: colors.charcoal,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    ...shadows.sheet,
  },
  pressed: { opacity: 0.9 },
  left: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1 },
  summary: { ...typography.bodyMedium, color: colors.white, flexShrink: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  action: { ...typography.button, color: colors.white },
});
