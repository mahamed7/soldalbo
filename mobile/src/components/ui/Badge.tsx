/**
 * Badge — 24 h pill with soft background, strong text and an optional 6 px dot (UI_UX_GUIDE §5).
 * StatusBadge and PaymentBadge use it; use it directly for "Open", "Closed", "Default", "-20 %".
 *
 * | Prop   | Type       | Default        | Notes |
 * |--------|------------|----------------|-------|
 * | label  | string     | —              | Always text, so status is never colour-only. |
 * | color  | ColorName  | 'textSecondary'| Strong colour: text and dot. |
 * | soft   | ColorName  | 'border'       | Background colour. |
 * | dot    | boolean    | true           | |
 * | icon   | IconName   | —              | Replaces the dot. |
 * | style  | StyleProp<ViewStyle> | —    | |
 * | testID | string     | —              | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, spacing, typography, type ColorName } from '../../theme';
import type { IconName } from './types';

export interface BadgeProps {
  label: string;
  color?: ColorName;
  soft?: ColorName;
  dot?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Badge({
  label,
  color = 'textSecondary',
  soft = 'border',
  dot = true,
  icon,
  style,
  testID,
}: BadgeProps) {
  const strong = colors[color];
  return (
    <View
      style={[styles.badge, { backgroundColor: colors[soft] }, style]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      testID={testID}
    >
      {icon ? (
        <Ionicons name={icon} size={12} color={strong} />
      ) : dot ? (
        <View style={[styles.dot, { backgroundColor: strong }]} />
      ) : null}
      <Text style={[styles.label, { color: strong }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: 24,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 2,
    paddingHorizontal: spacing.xs + 2,
    borderRadius: radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { ...typography.label },
});
