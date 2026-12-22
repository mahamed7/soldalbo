/**
 * RatingStars — 1–5 stars. Interactive when `onChange` is set (each star is a 48 dp button),
 * otherwise a read-only display.
 *
 * | Prop     | Type                    | Default | Notes |
 * |----------|-------------------------|---------|-------|
 * | value    | number                  | 0       | 0 = nothing chosen. |
 * | onChange | (value: number) => void | —       | |
 * | size     | number                  | 32      | Icon size. |
 * | disabled | boolean                 | false   | |
 * | testID   | string                  | 'rating' | Stars get `${testID}-1` … `-5`. |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';
import { colors, layout } from '../../theme';
import { Pressable } from '../ui/Pressable';

export interface RatingStarsProps {
  value?: number;
  onChange?: (value: number) => void;
  size?: number;
  disabled?: boolean;
  testID?: string;
}

const STARS = [1, 2, 3, 4, 5];

export function RatingStars({ value = 0, onChange, size = 32, disabled = false, testID = 'rating' }: RatingStarsProps) {
  if (!onChange) {
    return (
      <View style={styles.row} accessible accessibilityRole="text" accessibilityLabel={`Rated ${value} out of 5`}>
        {STARS.map((n) => (
          <Ionicons key={n} name={n <= value ? 'star' : 'star-outline'} size={size} color={colors.warning} />
        ))}
      </View>
    );
  }
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Rate this order">
      {STARS.map((n) => (
        <Pressable
          key={n}
          onPress={() => onChange(n)}
          disabled={disabled}
          accessibilityRole="radio"
          accessibilityLabel={`${n} star${n === 1 ? '' : 's'}`}
          accessibilityState={{ checked: value === n, disabled }}
          testID={`${testID}-${n}`}
          style={({ pressed }) => [styles.star, pressed && styles.pressed, disabled && styles.disabled]}
        >
          <Ionicons
            name={n <= value ? 'star' : 'star-outline'}
            size={size}
            color={n <= value ? colors.warning : colors.textMuted}
          />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  star: { minWidth: layout.minTouch, minHeight: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
});
