/**
 * PasswordStrengthHint — live checklist for the password policy (at least 8 characters, a letter,
 * a number). Put it under a PasswordField on Register, Reset password and Change password.
 *
 * | Prop     | Type   | Default | Notes |
 * |----------|--------|---------|-------|
 * | password | string | —       | Current value of the field. |
 * | style    | StyleProp<ViewStyle> | — | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography } from '../../theme';
import { PASSWORD_RULES } from './form';

export interface PasswordStrengthHintProps {
  password: string;
  style?: StyleProp<ViewStyle>;
}

export function PasswordStrengthHint({ password, style }: PasswordStrengthHintProps) {
  return (
    <View style={[styles.row, style]} accessible accessibilityLabel={describe(password)}>
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <View key={rule.label} style={styles.item}>
            <Ionicons
              name={ok ? 'checkmark-circle' : 'ellipse-outline'}
              size={16}
              color={ok ? colors.success : colors.textMuted}
            />
            <Text style={[styles.text, ok && styles.textOk]}>{rule.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

function describe(password: string) {
  const missing = PASSWORD_RULES.filter((r) => !r.test(password)).map((r) => r.label);
  return missing.length === 0
    ? 'Password meets all requirements'
    : `Password needs: ${missing.join(', ')}`;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: spacing.xxs },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  text: { ...typography.caption, color: colors.textSecondary },
  textOk: { color: colors.charcoal },
});
