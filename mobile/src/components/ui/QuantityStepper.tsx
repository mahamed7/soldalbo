/**
 * QuantityStepper — "–  2  +" pill (40 h; buttons 40 × 40 with hitSlop to 48 dp) (UI_UX_GUIDE §5).
 *
 * | Prop     | Type                   | Default | Notes |
 * |----------|------------------------|---------|-------|
 * | value    | number                 | —       | Controlled. |
 * | onChange | (next: number) => void | —       | Called with value ± 1, never outside [min, max]. |
 * | min      | number                 | 1       | `–` is disabled at min … |
 * | max      | number                 | 50      | `+` is disabled at max. |
 * | onRemove | () => void             | —       | … unless onRemove is set: then at min `–` becomes a red trash button (cart rows). |
 * | disabled | boolean                | false   | Disables both buttons. |
 * | itemName | string                 | —       | Used in accessibility labels ("Increase quantity of Bariis"). |
 * | testID   | string                 | —       | Buttons get `${testID}-decrease`, `-increase`, `-remove`; default prefix 'stepper'. |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import { hitSlopFor, type IconName } from './types';
import { Pressable } from './Pressable';

export interface QuantityStepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  onRemove?: () => void;
  disabled?: boolean;
  itemName?: string;
  testID?: string;
}

const SIZE = 40;

function StepButton({
  icon,
  onPress,
  disabled,
  filled,
  color,
  label,
  testID,
}: {
  icon: IconName;
  onPress: () => void;
  disabled: boolean;
  filled: boolean;
  color: string;
  label: string;
  testID: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlopFor(SIZE)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        filled && styles.filled,
        filled && pressed && styles.filledPressed,
        !filled && pressed && styles.plainPressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons name={icon} size={20} color={color} />
    </Pressable>
  );
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 50,
  onRemove,
  disabled = false,
  itemName,
  testID = 'stepper',
}: QuantityStepperProps) {
  const of = itemName ? ` of ${itemName}` : '';
  const atMin = value <= min;
  const atMax = value >= max;
  const showRemove = atMin && Boolean(onRemove);

  return (
    <View style={styles.pill} testID={testID}>
      {showRemove ? (
        <StepButton
          icon="trash-outline"
          onPress={() => onRemove?.()}
          disabled={disabled}
          filled={false}
          color={colors.error}
          label={itemName ? `Remove ${itemName}` : 'Remove item'}
          testID={`${testID}-remove`}
        />
      ) : (
        <StepButton
          icon="remove"
          onPress={() => onChange(Math.max(min, value - 1))}
          disabled={disabled || atMin}
          filled={false}
          color={colors.charcoal}
          label={`Decrease quantity${of}`}
          testID={`${testID}-decrease`}
        />
      )}
      <Text
        style={styles.value}
        accessibilityLabel={`Quantity${of}: ${value}`}
        accessibilityLiveRegion="polite"
        testID={`${testID}-value`}
      >
        {value}
      </Text>
      <StepButton
        icon="add"
        onPress={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || atMax}
        filled
        color={colors.white}
        label={`Increase quantity${of}`}
        testID={`${testID}-increase`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { backgroundColor: colors.primary },
  filledPressed: { backgroundColor: colors.primaryPressed },
  plainPressed: { backgroundColor: colors.background },
  disabled: { opacity: 0.4 },
  value: {
    ...typography.bodyMedium,
    color: colors.charcoal,
    minWidth: 28,
    textAlign: 'center',
    marginHorizontal: spacing.xxs,
  },
});
