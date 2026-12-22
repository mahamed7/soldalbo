/**
 * Card — white rounded container (radius 16, soft `card` shadow) (UI_UX_GUIDE §4–5).
 *
 * | Prop               | Type                                  | Default    | Notes |
 * |--------------------|---------------------------------------|------------|-------|
 * | children           | ReactNode                             | —          | |
 * | variant            | 'elevated' \| 'outlined' \| 'flat'    | 'elevated' | elevated = shadow, outlined = 1 px border, flat = no shadow/border. |
 * | padding            | number                                | 16         | Inner padding; use theme `spacing` values (0 for edge-to-edge images). |
 * | selected           | boolean                               | false      | `primarySoft` fill + 1.5 px `primary` border. |
 * | highlight          | ColorName                             | —          | Coloured 1.5 px border without the fill (e.g. 'warning' for pending admin cards). |
 * | onPress            | () => void                            | —          | Makes the whole card a button (pressed = slight fade). |
 * | disabled           | boolean                               | false      | Only with onPress. |
 * | accessibilityLabel | string                                | —          | Recommended with onPress. |
 * | style              | StyleProp<ViewStyle>                  | —          | |
 * | testID             | string                                | —          | |
 */
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing, type ColorName } from '../../theme';
import { Pressable } from './Pressable';

export type CardVariant = 'elevated' | 'outlined' | 'flat';

export interface CardProps {
  children?: ReactNode;
  variant?: CardVariant;
  padding?: number;
  selected?: boolean;
  highlight?: ColorName;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Card({
  children,
  variant = 'elevated',
  padding = spacing.md,
  selected = false,
  highlight,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: CardProps) {
  const base: StyleProp<ViewStyle> = [
    styles.card,
    { padding },
    variant === 'elevated' && shadows.card,
    variant === 'outlined' && styles.outlined,
    highlight ? { borderWidth: 1.5, borderColor: colors[highlight] } : null,
    selected && styles.selected,
  ];

  if (!onPress) {
    return (
      <View style={[base, style]} testID={testID} accessibilityLabel={accessibilityLabel}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, selected }}
      style={({ pressed }) => [base, pressed && styles.pressed, disabled && styles.disabled, style]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
  },
  outlined: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
});
