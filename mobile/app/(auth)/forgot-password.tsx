// C4 Forgot password (UI_UX_GUIDE §7): phone or email → Send code → C4b Reset password.
// The server answers 200 whether or not the account exists, and so does this screen.
import { useState } from 'react';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { StyleSheet, Text, View } from 'react-native';
import { authApi } from '../../src/api/auth';
import {
  AppHeader,
  applyServerError,
  Banner,
  Button,
  identifierSchema,
  normalizeIdentifier,
  Screen,
  TextField,
  useToast,
} from '../../src/components/ui';
import { colors, spacing, typography } from '../../src/theme';

const COPY = {
  title: 'Forgot password?',
  subtitle: 'Enter the phone number or email on your account. If password reset delivery is enabled, a 6-digit code will be sent.',
  identifier: 'Phone or email',
  submit: 'Send code',
  sent: 'If an account exists and delivery is enabled, a 6-digit reset code will be sent.',
  development: 'In this development environment, check the API server log for the reset code.',
  unavailable: 'Password reset messages are not configured right now. Try again later.',
};

const schema = z.object({ identifier: identifierSchema });
type FormValues = z.infer<typeof schema>;

export default function ForgotPassword() {
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { identifier: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const identifier = normalizeIdentifier(values.identifier);
    try {
      const result = await authApi.forgotPassword(identifier);
      if (result.deliveryMode === 'unavailable') {
        setFormError(COPY.unavailable);
        return;
      }
      toast.show(result.deliveryMode === 'development-log' ? COPY.development : COPY.sent);
      router.push({ pathname: '/reset-password', params: { identifier, deliveryMode: result.deliveryMode } });
    } catch (err) {
      // Only network, validation and rate-limit errors reach here; none reveal whether the account exists.
      setFormError(applyServerError(err, setError, { fields: ['identifier'] }));
    }
  });

  return (
    <Screen scroll statusBarStyle="dark" header={<AppHeader />} contentContainerStyle={styles.content}>
      <View style={styles.intro}>
        <Text style={styles.title} accessibilityRole="header">
          {COPY.title}
        </Text>
        <Text style={styles.subtitle}>{COPY.subtitle}</Text>
      </View>

      <View style={styles.form}>
        <Controller
          control={control}
          name="identifier"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label={COPY.identifier}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.identifier?.message}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="send"
              onSubmitEditing={() => onSubmit()}
              testID="forgot-identifier"
            />
          )}
        />

        {formError ? <Banner tone="error" message={formError} testID="forgot-error" /> : null}

        <Button title={COPY.submit} onPress={() => onSubmit()} loading={isSubmitting} testID="forgot-submit" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center' },
  intro: { gap: spacing.xs, marginBottom: spacing.xl },
  title: { ...typography.display, color: colors.charcoal },
  subtitle: { ...typography.body, color: colors.textSecondary },
  form: { gap: spacing.lg },
});
