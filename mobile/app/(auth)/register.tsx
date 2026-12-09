// C3 Register (UI_UX_GUIDE §7): full name, phone (+252), email (optional), password with
// strength hint, confirm password, terms caption, Create account.
import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import {
  AppHeader,
  applyServerError,
  Banner,
  Button,
  isValidEmail,
  PasswordField,
  passwordSchema,
  PasswordStrengthHint,
  PhoneField,
  phoneSchema,
  Screen,
  TextField,
  TextLink,
} from '../../src/components/ui';
import { useAuth } from '../../src/hooks/useAuth';
import { colors, spacing, typography } from '../../src/theme';
import { normalizePhone } from '../../src/utils/phone';

const COPY = {
  title: 'Create account',
  subtitle: 'Order from Borama restaurants for pickup or delivery.',
  name: 'Full name',
  namePlaceholder: 'e.g. Amina Yusuf',
  phone: 'Phone number',
  email: 'Email (optional)',
  emailPlaceholder: 'you@example.com',
  password: 'Password',
  confirm: 'Confirm password',
  terms: 'By creating an account you agree to the SoDalbo terms of use and privacy policy.',
  submit: 'Create account',
  footerPrompt: 'Already have an account?',
  footerLink: 'Log in',
};

const schema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter your full name')
      .min(2, 'Name is too short')
      .max(60, 'Name is too long'),
    phone: phoneSchema,
    email: z
      .string()
      .trim()
      .max(120, 'Email is too long')
      .refine((v) => v === '' || isValidEmail(v), 'Enter a valid email'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
type FormValues = z.infer<typeof schema>;

const FIELDS = ['name', 'phone', 'email', 'password', 'confirmPassword'] as const;

export default function Register() {
  const { register } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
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
    defaultValues: { name: '', phone: '', email: '', password: '', confirmPassword: '' },
  });
  const password = watch('password');

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await register({
        name: values.name.trim(),
        // The schema already checked that the number normalizes.
        phone: normalizePhone(values.phone) ?? values.phone,
        email: values.email.trim() ? values.email.trim().toLowerCase() : undefined,
        password: values.password,
      });
      router.replace('/');
    } catch (err) {
      setFormError(applyServerError(err, setError, { fields: FIELDS }));
    }
  });

  /** Lets a field's ref reach both react-hook-form (focus on error) and our "next" chain. */
  const bindRef =
    (rhfRef: (node: TextInputInstance | null) => void, local: { current: TextInputInstance | null }) =>
    (node: TextInputInstance | null) => {
      rhfRef(node);
      local.current = node;
    };

  return (
    <Screen scroll statusBarStyle="dark" header={<AppHeader />}>
      <View style={styles.intro}>
        <Text style={styles.title} accessibilityRole="header">
          {COPY.title}
        </Text>
        <Text style={styles.subtitle}>{COPY.subtitle}</Text>
      </View>

      <View style={styles.form}>
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label={COPY.name}
              placeholder={COPY.namePlaceholder}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.name?.message}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => phoneRef.current?.focus()}
              testID="register-name"
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <PhoneField
              ref={bindRef(ref, phoneRef)}
              label={COPY.phone}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.phone?.message}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => emailRef.current?.focus()}
              testID="register-phone"
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={bindRef(ref, emailRef)}
              label={COPY.email}
              placeholder={COPY.emailPlaceholder}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              testID="register-email"
            />
          )}
        />
        <View style={styles.passwordGroup}>
          <Controller
            control={control}
            name="password"
            render={({ field: { value, onChange, onBlur, ref } }) => (
              <PasswordField
                ref={bindRef(ref, passwordRef)}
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
                testID="register-password"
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
              ref={bindRef(ref, confirmRef)}
              label={COPY.confirm}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.confirmPassword?.message}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={() => onSubmit()}
              testID="register-confirm"
            />
          )}
        />

        <Text style={styles.terms}>{COPY.terms}</Text>

        {formError ? <Banner tone="error" message={formError} testID="register-error" /> : null}

        <Button
          title={COPY.submit}
          onPress={() => onSubmit()}
          loading={isSubmitting}
          testID="register-submit"
        />

        <View style={styles.footer}>
          <Text style={styles.footerPrompt}>{COPY.footerPrompt}</Text>
          <TextLink label={COPY.footerLink} onPress={() => router.replace('/login')} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.xs, marginBottom: spacing.xl },
  title: { ...typography.display, color: colors.charcoal },
  subtitle: { ...typography.body, color: colors.textSecondary },
  form: { gap: spacing.lg },
  passwordGroup: { gap: spacing.xs },
  terms: { ...typography.caption, color: colors.textSecondary },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xxs,
    marginTop: spacing.xs,
  },
  footerPrompt: { ...typography.body, color: colors.textSecondary },
});
