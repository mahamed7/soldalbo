/**
 * Logo — the "SoDalbo" wordmark (Poppins Bold, orange) with an optional app-icon tile
 * (orange rounded square with a white "q") (UI_UX_GUIDE §1).
 *
 * | Prop    | Type                       | Default    | Notes |
 * |---------|----------------------------|------------|-------|
 * | variant | 'full' \| 'mark' \| 'wordmark' | 'full' | full = tile + wordmark, mark = tile only, wordmark = text only. |
 * | size    | number                     | 40         | Tile size; the wordmark scales with it. |
 * | onDark  | boolean                    | false      | On dark backgrounds the wordmark uses brand `primary`; on light ones `primaryText` (AA contrast, D-15). |
 * | style   | StyleProp<ViewStyle>       | —          | |
 */
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, spacing } from '../../theme';

export interface LogoProps {
  variant?: 'full' | 'mark' | 'wordmark';
  size?: number;
  onDark?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const APP_NAME = 'SoDalbo';

export function Logo({ variant = 'full', size = 40, onDark = false, style }: LogoProps) {
  const showMark = variant !== 'wordmark';
  const showWord = variant !== 'mark';
  return (
    <View
      style={[styles.row, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={APP_NAME}
    >
      {showMark ? (
        <View
          style={[
            styles.tile,
            { width: size, height: size, borderRadius: Math.round(size * 0.28) },
          ]}
        >
          <Text
            style={[styles.tileLetter, { fontSize: Math.round(size * 0.6), lineHeight: Math.round(size * 0.8) }]}
            maxFontSizeMultiplier={1}
          >
            S
          </Text>
        </View>
      ) : null}
      {showWord ? (
        <Text
          style={[
            styles.word,
            {
              fontSize: Math.round(size * 0.7),
              lineHeight: Math.round(size * 0.95),
              color: onDark ? colors.primary : colors.primaryText,
            },
          ]}
          maxFontSizeMultiplier={1}
        >
          {APP_NAME}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tile: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLetter: { fontFamily: fonts.bold, color: colors.white, includeFontPadding: false },
  word: { fontFamily: fonts.bold, includeFontPadding: false, letterSpacing: -0.5 },
});
