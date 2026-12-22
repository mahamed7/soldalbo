/**
 * Chip — 36 h selectable pill for filters and cuisines (UI_UX_GUIDE §5). Put several in a
 * horizontal ScrollView with `gap: 8`.
 *
 * | Prop               | Type        | Default | Notes |
 * |--------------------|-------------|---------|-------|
 * | label              | string      | —       | |
 * | selected           | boolean     | false   | `primarySoft` fill, `primary` border and orange text (readable, D-15); otherwise `surface` + border. |
 * | onPress            | () => void  | —       | Without it the chip is a static tag. |
 * | count              | number      | —       | Shown after the label ("Pending 2"), e.g. admin status filters. |
 * | icon               | IconName    | —       | Leading icon. |
 * | disabled           | boolean     | false   | |
 * | accessibilityLabel | string      | label (+ count) | |
 * | testID             | string      | —       | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import { hitSlopFor, type IconName } from './types';
import { Pressable } from './Pressable';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  count?: number;
  icon?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

const CHIP_HEIGHT = 36;

export function Chip({
  label,
  selected = false,
  onPress,
  count,
  icon,
  disabled = false,
  accessibilityLabel,
  testID,
}: ChipProps) {
  const fg = selected ? colors.primaryText : colors.charcoal;
  const text = count === undefined ? label : `${label} ${count}`;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlopFor(CHIP_HEIGHT)}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={accessibilityLabel ?? text}
      accessibilityState={{ selected, disabled }}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.selected : styles.unselected,
        pressed && onPress && !selected ? styles.pressed : null,
        pressed && onPress && selected ? styles.selectedPressed : null,
        disabled && styles.disabled,
      ]}
    >
      {icon ? <Ionicons name={icon} size={16} color={fg} /> : null}
      <Text style={[typography.bodyMedium, { color: fg }]} numberOfLines={1}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: CHIP_HEIGHT,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs + 2,
  },
  unselected: { backgroundColor: colors.surface, borderColor: colors.border },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  pressed: { backgroundColor: colors.background },
  selectedPressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});
