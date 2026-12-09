/**
 * PasswordField — TextField with a show/hide (eye) toggle.
 *
 * Takes every TextField prop except `secureTextEntry` and `right`. Defaults: label "Password",
 * autoCapitalize "none", autoCorrect false, textContentType "password".
 * For new passwords pass `textContentType="newPassword"` and `autoComplete="new-password"`.
 * The toggle is a 48 dp button labelled "Show password" / "Hide password".
 */
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';
import { colors, layout, spacing } from '../../theme';
import { TextField, type TextFieldProps } from './TextField';

export type PasswordFieldProps = Omit<TextFieldProps, 'secureTextEntry' | 'right'>;

export function PasswordField({ label = 'Password', disabled, ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      label={label}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="current-password"
      textContentType="password"
      disabled={disabled}
      {...props}
      secureTextEntry={!visible}
      right={
        <Pressable
          onPress={() => setVisible((v) => !v)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          style={styles.toggle}
          testID="password-visibility-toggle"
        >
          <Ionicons
            name={visible ? 'eye-off-outline' : 'eye-outline'}
            size={22}
            color={colors.textSecondary}
          />
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  toggle: {
    width: layout.minTouch,
    height: layout.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -spacing.sm,
  },
});
