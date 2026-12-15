/**
 * Toggle — the one on/off switch used in the app: green track when on, white thumb, 48 dp touch area.
 *
 * | Prop               | Type                    | Default | Notes |
 * |--------------------|-------------------------|---------|-------|
 * | value              | boolean                 | —       | |
 * | onValueChange      | (next: boolean) => void | —       | |
 * | disabled           | boolean                 | false   | |
 * | accessibilityLabel | string                  | —       | Say what it switches, e.g. "Open on Monday". |
 * | decorative         | boolean                 | false   | Hides it from screen readers when a parent row is already the switch. |
 * | onDark             | boolean                 | false   | Lighter "off" track for charcoal backgrounds. |
 * | testID             | string                  | —       | |
 */
import { Platform, StyleSheet, Switch, View } from 'react-native';
import { colors, layout } from '../../theme';

export interface ToggleProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  decorative?: boolean;
  onDark?: boolean;
  testID?: string;
}

// react-native-web colours the "on" thumb with its own prop and defaults to teal.
const WEB_THUMB = Platform.OS === 'web' ? { activeThumbColor: colors.white } : {};

export function Toggle({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
  decorative = false,
  onDark = false,
  testID,
}: ToggleProps) {
  const off = onDark ? colors.textSecondary : colors.switchOff;
  return (
    <View style={styles.box}>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: off, true: colors.success }}
        thumbColor={colors.white}
        ios_backgroundColor={off}
        accessibilityLabel={accessibilityLabel}
        importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={decorative}
        testID={testID}
        {...WEB_THUMB}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: layout.minTouch, minWidth: layout.minTouch, alignItems: 'flex-end', justifyContent: 'center' },
});
