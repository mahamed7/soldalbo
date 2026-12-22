/**
 * RadioCard — selectable card with a radio circle (Checkout payment method, delivery address).
 * Selected: `primarySoft` fill + 1.5 px `primary` border. Wrap a group in a View with
 * `accessibilityRole="radiogroup"`.
 *
 * | Prop        | Type        | Default | Notes |
 * |-------------|-------------|---------|-------|
 * | title       | string      | —       | bodyMedium/semibold. |
 * | description | string      | —       | caption under the title. |
 * | selected    | boolean     | —       | |
 * | onPress     | () => void  | —       | |
 * | icon        | IconName    | —       | Right-side icon (e.g. 'wallet-outline', 'location-outline'). |
 * | disabled    | boolean     | false   | |
 * | children    | ReactNode   | —       | Extra content under the description (only shown when selected if `expandOnSelect`). |
 * | expandOnSelect | boolean  | false   | |
 * | testID      | string      | —       | |
 */
import type { ReactNode } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing, typography } from '../../theme';
import type { IconName } from './types';
import { Pressable } from './Pressable';

export interface RadioCardProps {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  disabled?: boolean;
  children?: ReactNode;
  expandOnSelect?: boolean;
  testID?: string;
}

export function RadioCard({
  title,
  description,
  selected,
  onPress,
  icon,
  disabled = false,
  children,
  expandOnSelect = false,
  testID,
}: RadioCardProps) {
  const showChildren = children && (!expandOnSelect || selected);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={description ? `${title}, ${description}` : title}
      accessibilityState={{ checked: selected, disabled }}
      testID={testID}
      style={({ pressed }) => [
        styles.card,
        selected ? styles.selected : styles.unselected,
        pressed && !selected && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
        {showChildren ? <View style={styles.children}>{children}</View> : null}
      </View>
      {icon ? (
        <Ionicons name={icon} size={22} color={selected ? colors.primary : colors.textSecondary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    minHeight: 56,
  },
  unselected: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  selected: { backgroundColor: colors.primarySoft, borderWidth: 1.5, borderColor: colors.primary },
  pressed: { backgroundColor: colors.background },
  disabled: { opacity: 0.4 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioSelected: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  body: { flex: 1, gap: 2 },
  title: { ...typography.bodyMedium, fontFamily: fonts.semibold, color: colors.charcoal },
  description: { ...typography.caption, color: colors.textSecondary },
  children: { marginTop: spacing.xs },
});
