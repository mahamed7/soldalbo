// C4b Reset password (UI_UX_GUIDE §7): 6-digit code boxes, new password, confirm → Reset password;
// success toast → Login. Opened from Forgot password with the `identifier` route param.
import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { authApi } from '../../src/api/auth';
import {
  AppHeader,
  applyServerError,
  Banner,
  Button,
  CodeInput,
  EmptyState,
  PasswordField,
  passwordSchema,
  PasswordStrengthHint,
  Screen,
  TextLink,
  useToast,
} from '../../src/components/ui';
import { colors, spacing, typography } from '../../src/theme';
import { formatPhone } from '../../src/utils/phone';

const COPY = {
  title: 'Reset password',
  subtitle: (who: string) =>
    `If an account exists for ${who} and reset delivery is configured, a 6-digit code is on its way. Enter it below with your new password.`,
  developmentSubtitle: 'In this development environment, check the API server log for the 6-digit code. Enter it below with your new password.',
  code: '6-digit code',
  password: 'New password',
  confirm: 'Confirm new password',
  submit: 'Reset password',
  resendPrompt: "Didn't get a code?",
  resend: 'Send again',
  resent: 'If an account exists and delivery is enabled, a new reset code will be sent.',
  development: 'In this development environment, check the API server log for the new reset code.',
  unavailable: 'Password reset messages are not configured right now. Try again later.',
  success: 'Password reset. Log in with your new password.',
  missingTitle: 'Start again',
  missingMessage: 'We need your phone number or email to reset your password.',
  missingAction: 'Enter phone or email',
};

const schema = z
  .object({
    code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
type FormValues = z.infer<typeof schema>;

export default function ResetPassword() {
  const { identifier, deliveryMode } = useLocalSearchParams<{ identifier?: string; deliveryMode?: string }>();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const {
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { code: '', password: '', confirmPassword: '' },
  });
  const password = watch('password');

  if (!identifier) {
    return (
      <Screen statusBarStyle="dark" header={<AppHeader />}>
        <EmptyState
          icon="key-outline"
          title={COPY.missingTitle}
          message={COPY.missingMessage}
          actionLabel={COPY.missingAction}
          onAction={() => router.replace('/forgot-password')}
          style={styles.flex}
        />
      </Screen>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.resetPassword({ identifier, code: values.code, newPassword: values.password });
      toast.success(COPY.success);
      router.dismissTo('/login');
    } catch (err) {
      setFormError(
        applyServerError(err, setError, {
          fields: ['code', 'password', 'confirmPassword'],
          fieldMap: { newPassword: 'password' },
        }),
      );
    }
  });

  const resend = async () => {
    setFormError(null);
    setResending(true);
    try {
      const result = await authApi.forgotPassword(identifier);
      if (result.deliveryMode === 'unavailable') {
        setFormError(COPY.unavailable);
        return;
      }
      toast.show(result.deliveryMode === 'development-log' ? COPY.development : COPY.resent);
    } catch (err) {
      setFormError(applyServerError(err, setError, { fields: [] }));
    } finally {
      setResending(false);
    }
  };

  const who = identifier.includes('@') ? identifier : formatPhone(identifier);

  return (
    <Screen scroll statusBarStyle="dark" header={<AppHeader />}>
      <View style={styles.intro}>
        <Text style={styles.title} accessibilityRole="header">
          {COPY.title}
        </Text>
        <Text style={styles.subtitle}>
          {deliveryMode === 'development-log' ? COPY.developmentSubtitle : COPY.subtitle(who)}
        </Text>
      </View>

      <View style={styles.form}>
        <View style={styles.group}>
          <Controller
            control={control}
            name="code"
            render={({ field: { value, onChange, onBlur, ref } }) => (
              <CodeInput
                ref={ref}
                label={COPY.code}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.code?.message}
                autoFocus
                onComplete={() => passwordRef.current?.focus()}
                testID="reset-code"
              />
            )}
          />
          <View style={styles.resendRow}>
            <Text style={styles.resendPrompt}>{COPY.resendPrompt}</Text>
            <TextLink label={COPY.resend} onPress={resend} disabled={resending} testID="reset-resend" />
          </View>
        </View>

        <View style={styles.group}>
          <Controller
            control={control}
            name="password"
            render={({ field: { value, onChange, onBlur, ref } }) => (
              <PasswordField
                ref={(node) => {
                  ref(node);
                  passwordRef.current = node;
                }}
                label={COPY.password}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => confirmRef.current?.focus()}
                testID="reset-password"
              />
            )}
          />
          <PasswordStrengthHint password={password} />
        </View>

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <PasswordField
              ref={(node) => {
                ref(node);
                confirmRef.current = node;
              }}
              label={COPY.confirm}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.confirmPassword?.message}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={() => onSubmit()}
              testID="reset-confirm"
            />
          )}
        />

        {formError ? <Banner tone="error" message={formError} testID="reset-error" /> : null}

        <Button title={COPY.submit} onPress={() => onSubmit()} loading={isSubmitting} testID="reset-submit" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  intro: { gap: spacing.xs, marginBottom: spacing.xl },
  title: { ...typography.display, color: colors.charcoal },
  subtitle: { ...typography.body, color: colors.textSecondary },
  form: { gap: spacing.lg },
  group: { gap: spacing.xs },
  resendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  resendPrompt: { ...typography.caption, color: colors.textSecondary },
});
