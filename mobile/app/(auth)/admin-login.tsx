// A1 Admin login (UI_UX_GUIDE §8, design/screens/admin/01-A1-login.png).
// A customer account gets the same generic error as a wrong password (no role disclosure).
import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import {
  applyServerError,
  Banner,
  Button,
  Card,
  goBackOrHome,
  identifierSchema,
  Logo,
  normalizeIdentifier,
  PasswordField,
  Screen,
  TextField,
  TextLink,
} from '../../src/components/ui';
import { useAuth } from '../../src/hooks/useAuth';
import { colors, fonts, radius, spacing, typography } from '../../src/theme';

const COPY = {
  overline: 'RESTAURANT PORTAL',
  title: 'Sign in to manage orders',
  identifier: 'Phone or email',
  submit: 'Sign in',
  note: 'Accounts are created by the SoDalbo team for each restaurant.',
  back: 'Back to customer app',
  invalidCredentials: 'Phone/email or password is incorrect',
};

const schema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, 'Enter your password'),
});
type FormValues = z.infer<typeof schema>;

export default function AdminLogin() {
  const { adminLogin } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { identifier: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ identifier, password }) => {
    setFormError(null);
    try {
      await adminLogin(normalizeIdentifier(identifier), password);
      router.replace('/');
    } catch (err) {
      setFormError(
        applyServerError(err, setError, {
          fields: ['identifier', 'password'],
          messages: { INVALID_CREDENTIALS: COPY.invalidCredentials },
        }),
      );
    }
  });

  return (
    <Screen
      scroll
      backgroundColor={colors.charcoal}
      statusBarStyle="light"
      contentContainerStyle={styles.content}
    >
      <View style={styles.brand}>
        <Logo variant="mark" size={64} />
        <Text style={styles.overline}>{COPY.overline}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {COPY.title}
        </Text>
      </View>

      <Card padding={spacing.lg} style={styles.card}>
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
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              testID="admin-login-identifier"
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <PasswordField
              ref={(node) => {
                ref(node);
                passwordRef.current = node;
              }}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
              returnKeyType="go"
              onSubmitEditing={() => onSubmit()}
              testID="admin-login-password"
            />
          )}
        />

        {formError ? <Banner tone="error" message={formError} testID="admin-login-error" /> : null}

        <Button
          title={COPY.submit}
          onPress={() => onSubmit()}
          loading={isSubmitting}
          testID="admin-login-submit"
        />
        <Text style={styles.note}>{COPY.note}</Text>
      </Card>

      <TextLink
        label={COPY.back}
        leftIcon="arrow-back"
        inverse
        muted
        onPress={goBackOrHome}
        style={styles.back}
        testID="admin-login-back"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center', paddingTop: spacing.xxl },
  brand: { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xl },
  overline: {
    ...typography.label,
    fontFamily: fonts.semibold,
    color: colors.primary,
    letterSpacing: 1.5,
    marginTop: spacing.sm,
  },
  title: { ...typography.h1, color: colors.white, textAlign: 'center' },
  card: { gap: spacing.lg, borderRadius: radius.xl },
  note: { ...typography.caption, color: colors.textSecondary },
  back: { alignSelf: 'center', marginTop: spacing.xl },
});
