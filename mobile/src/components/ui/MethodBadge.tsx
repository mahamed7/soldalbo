/**
 * MethodBadge — payment method as a text badge ("ZAAD", "eDahab", "Cash"), no third-party logos
 * (UI_UX_GUIDE §5). Labels come from PAYMENT_METHOD_LABEL.
 *
 * | Prop   | Type          | Default | Notes |
 * |--------|---------------|---------|-------|
 * | method | PaymentMethod | —       | 'zaad' \| 'edahab' \| 'cash'. |
 * | style  | StyleProp<ViewStyle> | — | |
 * | testID | string        | —       | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { PAYMENT_METHOD_LABEL, type PaymentMethod } from '../../constants/payment';
import { colors, radius, spacing, typography } from '../../theme';

export interface MethodBadgeProps {
  method: PaymentMethod;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function MethodBadge({ method, style, testID }: MethodBadgeProps) {
  const label = PAYMENT_METHOD_LABEL[method];
  return (
    <View
      style={[styles.badge, style]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Payment method: ${label}`}
      testID={testID}
    >
      <Ionicons
        name={method === 'cash' ? 'cash-outline' : 'phone-portrait-outline'}
        size={14}
        color={colors.charcoal}
      />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 2,
    paddingHorizontal: spacing.xs + 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  label: { ...typography.label, color: colors.charcoal },
});
