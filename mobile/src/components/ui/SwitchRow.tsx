/**
 * SwitchRow — settings row with a title, optional subtitle/icon and an on/off switch
 * (Restaurant settings, menu item availability, "Set as default"). The whole row toggles.
 *
 * | Prop          | Type                     | Default | Notes |
 * |---------------|--------------------------|---------|-------|
 * | title         | string                   | —       | |
 * | subtitle      | string                   | —       | caption. |
 * | value         | boolean                  | —       | |
 * | onValueChange | (next: boolean) => void  | —       | |
 * | icon          | IconName                 | —       | 40 dp soft circle on the left. |
 * | disabled      | boolean                  | false   | |
 * | style         | StyleProp<ViewStyle>     | —       | |
 * | testID        | string                   | —       | The Switch gets `${testID}-switch`. |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Switch, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography } from '../../theme';
import type { IconName } from './types';

export interface SwitchRowProps {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
  icon,
  disabled = false,
  style,
  testID,
}: SwitchRowProps) {
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityState={{ checked: value, disabled }}
      testID={testID}
      style={[styles.row, disabled && styles.disabled, style]}
    >
      {icon ? (
        <View style={styles.iconCircle}>
          <Ionicons name={icon} size={20} color={colors.primaryText} />
        </View>
      ) : null}
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.border}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        testID={testID ? `${testID}-switch` : undefined}
      />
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
  disabled: { opacity: 0.4 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  text: { flex: 1, gap: 2 },
  title: { ...typography.bodyMedium, color: colors.charcoal },
  subtitle: { ...typography.caption, color: colors.textSecondary },
});
