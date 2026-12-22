/**
 * ListItem — settings/menu row: icon, title, subtitle, chevron (Profile, More hub, Payments list).
 *
 * | Prop               | Type        | Default    | Notes |
 * |--------------------|-------------|------------|-------|
 * | title              | string      | —          | bodyMedium. |
 * | subtitle           | string      | —          | caption, up to 2 lines. |
 * | icon               | IconName    | —          | Shown in a 40 dp soft circle. |
 * | onPress            | () => void  | —          | Makes the row a button (min height 56). |
 * | showChevron        | boolean     | !!onPress  | |
 * | right              | ReactNode   | —          | Replaces the chevron (badge, count, value). |
 * | destructive        | boolean     | false      | Red icon and title (Log out). |
 * | disabled           | boolean     | false      | |
 * | accessibilityLabel | string      | title      | |
 * | style              | StyleProp<ViewStyle> | — | |
 * | testID             | string      | —          | |
 */
import type { ReactNode } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography } from '../../theme';
import type { IconName } from './types';
import { Pressable } from './Pressable';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  onPress?: () => void;
  showChevron?: boolean;
  right?: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function ListItem({
  title,
  subtitle,
  icon,
  onPress,
  showChevron,
  right,
  destructive = false,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: ListItemProps) {
  const chevron = showChevron ?? Boolean(onPress);
  const fg = destructive ? colors.errorText : colors.charcoal;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
      accessibilityState={{ disabled }}
      testID={testID}
      style={({ pressed }) => [
        styles.row,
        pressed && onPress ? styles.pressed : null,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: destructive ? colors.errorSoft : colors.primarySoft },
          ]}
        >
          <Ionicons name={icon} size={20} color={destructive ? colors.error : colors.primaryText} />
        </View>
      ) : null}
      <View style={styles.text}>
        <Text style={[typography.bodyMedium, { color: fg }]}>{title}</Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {!right && chevron ? (
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  subtitle: { ...typography.caption, color: colors.textSecondary },
});
