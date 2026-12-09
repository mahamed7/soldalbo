/**
 * Divider — 1 px `border` line.
 *
 * | Prop     | Type                  | Default | Notes |
 * |----------|-----------------------|---------|-------|
 * | vertical | boolean               | false   | Vertical line (stretches to the row height). |
 * | inset    | number                | 0       | Left inset (horizontal) or top/bottom inset (vertical). |
 * | spacing  | number                | 0       | Margin on both sides of the line (use theme spacing). |
 * | style    | StyleProp<ViewStyle>  | —       | |
 */
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../../theme';

export interface DividerProps {
  vertical?: boolean;
  inset?: number;
  spacing?: number;
  style?: StyleProp<ViewStyle>;
}

export function Divider({ vertical = false, inset = 0, spacing = 0, style }: DividerProps) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      style={[
        vertical
          ? { width: 1, alignSelf: 'stretch', marginHorizontal: spacing, marginVertical: inset }
          : { height: 1, marginVertical: spacing, marginLeft: inset },
        styles.line,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: { backgroundColor: colors.border },
});
