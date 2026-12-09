/**
 * PhoneField — TextField with a fixed "+252" prefix chip (Somaliland numbers).
 *
 * Takes every TextField prop except `left` and `keyboardType`. Defaults: label "Phone number",
 * placeholder "63 400 0001", phone keypad, autoComplete "tel".
 *
 * `value` is the local part exactly as typed ("63 400 0001", "063…", or even "+25263…").
 * Before sending it to the API run `normalizePhone(value)` from `src/utils/phone`, which returns
 * "+252634000001" or null when the number is invalid.
 */
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import { TextField, type TextFieldProps } from './TextField';

export type PhoneFieldProps = Omit<TextFieldProps, 'left' | 'keyboardType'>;

export const PHONE_PREFIX = '+252';

export function PhoneField({
  label = 'Phone number',
  placeholder = '63 400 0001',
  accessibilityHint,
  ...props
}: PhoneFieldProps) {
  return (
    <TextField
      label={label}
      placeholder={placeholder}
      autoComplete="tel"
      textContentType="telephoneNumber"
      maxLength={16}
      accessibilityHint={accessibilityHint ?? `Country code ${PHONE_PREFIX} is added for you`}
      {...props}
      keyboardType="phone-pad"
      left={
        <View style={styles.prefix} accessible={false} importantForAccessibility="no-hide-descendants">
          <Text style={styles.prefixText}>{PHONE_PREFIX}</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  prefix: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    marginRight: spacing.sm,
  },
  prefixText: {
    ...typography.bodyMedium,
    color: colors.charcoal,
  },
});
