/**
 * SegmentedControl — 2–4 equal segments in a grey track; the selected one is a white raised pill
 * (Checkout Pickup/Delivery, Orders Active/Past, Payments To verify/All).
 *
 * | Prop     | Type                                   | Default | Notes |
 * |----------|----------------------------------------|---------|-------|
 * | options  | SegmentOption<T>[]                     | —       | { value, label, icon?, disabled?, hint? }. `hint` is shown under a disabled label (e.g. "Not offered"). |
 * | value    | T (string)                             | —       | Selected value. |
 * | onChange | (value: T) => void                     | —       | Not called for disabled options. |
 * | accessibilityLabel | string                       | —       | Name of the whole control ("How do you want it?"). |
 * | style    | StyleProp<ViewStyle>                   | —       | |
 * | testID   | string                                 | —       | Segments get `${testID}-${value}`; default prefix 'segment'. |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing, typography } from '../../theme';
import type { IconName } from './types';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  disabled?: boolean;
  hint?: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  style,
  testID = 'segment',
}: SegmentedControlProps<T>) {
  return (
    <View
      style={[styles.track, style]}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const fg = option.disabled ? colors.textMuted : selected ? colors.charcoal : colors.textSecondary;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (!selected) onChange(option.value);
            }}
            disabled={option.disabled}
            hitSlop={{ top: 5, bottom: 5 }}
            accessibilityRole="tab"
            accessibilityLabel={option.disabled && option.hint ? `${option.label}, ${option.hint}` : option.label}
            accessibilityState={{ selected, disabled: Boolean(option.disabled) }}
            testID={`${testID}-${option.value}`}
            style={[styles.segment, selected && styles.selected]}
          >
            <View style={styles.labelRow}>
              {option.icon ? (
                <Ionicons
                  name={option.icon}
                  size={18}
                  color={selected && !option.disabled ? colors.primary : fg}
                />
              ) : null}
              <Text style={[typography.bodyMedium, { color: fg }]} numberOfLines={1}>
                {option.label}
              </Text>
            </View>
            {option.disabled && option.hint ? (
              <Text style={styles.hint} numberOfLines={1}>
                {option.hint}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: spacing.xxs,
    gap: spacing.xxs,
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
  },
  selected: {
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs - 2,
  },
  hint: { ...typography.label, color: colors.textMuted },
});
