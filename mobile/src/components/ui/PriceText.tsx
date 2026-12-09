/**
 * PriceText — money in integer cents, formatted with formatMoney() (UI_UX_GUIDE §3 `price`).
 * Offer style: when `compareAtCents` is higher than `cents`, the price turns `primaryText` and the
 * old price is shown struck-through in `textMuted`.
 *
 * | Prop           | Type                     | Default    | Notes |
 * |----------------|--------------------------|------------|-------|
 * | cents          | number                   | —          | Integer cents (1250 → "$12.50"). |
 * | compareAtCents | number                   | —          | Original price for offers. |
 * | size           | 'sm' \| 'md' \| 'lg'     | 'md'       | sm = caption-sized (rows), md = price token, lg = h1 (totals, payment amount). |
 * | prefix         | string                   | —          | e.g. "now " → "now $3.00". |
 * | color          | string                   | charcoal   | Colour of the price when not an offer. |
 * | style          | StyleProp<ViewStyle>     | —          | |
 * | testID         | string                   | —          | |
 */
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { colors, fonts, spacing, typography } from '../../theme';
import { formatMoney } from '../../utils/formatMoney';

export interface PriceTextProps {
  cents: number;
  compareAtCents?: number;
  size?: 'sm' | 'md' | 'lg';
  prefix?: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const SIZES: Record<'sm' | 'md' | 'lg', TextStyle> = {
  sm: { ...typography.caption, fontFamily: fonts.semibold },
  md: typography.price,
  lg: { ...typography.h1, fontFamily: fonts.bold },
};

export function PriceText({
  cents,
  compareAtCents,
  size = 'md',
  prefix,
  color = colors.charcoal,
  style,
  testID,
}: PriceTextProps) {
  const isOffer = compareAtCents !== undefined && compareAtCents > cents;
  const price = formatMoney(cents);
  const label = isOffer ? `${price}, was ${formatMoney(compareAtCents)}` : price;

  return (
    <View
      style={[styles.row, style]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={prefix ? `${prefix}${label}` : label}
      testID={testID}
    >
      <Text style={[SIZES[size], { color: isOffer ? colors.primaryText : color }]}>
        {prefix}
        {price}
      </Text>
      {isOffer ? (
        <Text style={[size === 'lg' ? typography.body : typography.caption, styles.compareAt]}>
          {formatMoney(compareAtCents)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: spacing.xs - 2,
  },
  compareAt: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
});
