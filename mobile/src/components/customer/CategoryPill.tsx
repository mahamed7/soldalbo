/**
 * CategoryPill — one tab of the sticky menu-category bar on the Restaurant screen (C7 design:
 * text tab with an orange underline when selected). 48 dp tall.
 *
 * | Prop     | Type       | Default | Notes |
 * |----------|------------|---------|-------|
 * | label    | string     | —       | |
 * | selected | boolean    | false   | primaryText label + 2 dp primary underline. |
 * | onPress  | () => void | —       | |
 * | testID   | string     | —       | |
 */
import { StyleSheet, Text } from 'react-native';
import { colors, fonts, layout, spacing, typography } from '../../theme';
import { Pressable } from '../ui/Pressable';

export interface CategoryPillProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  testID?: string;
}

export function CategoryPill({ label, selected = false, onPress, testID }: CategoryPillProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      testID={testID}
      style={({ pressed }) => [styles.tab, selected && styles.selected, pressed && styles.pressed]}
    >
      <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: {
    minHeight: layout.minTouch,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  selected: { borderBottomColor: colors.primary },
  pressed: { opacity: 0.7 },
  label: { ...typography.body, color: colors.textSecondary },
  labelSelected: { fontFamily: fonts.medium, color: colors.primaryText },
});
