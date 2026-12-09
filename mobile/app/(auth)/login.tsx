// C2 Login (UI_UX_GUIDE §7, design/screens/customer/02-C2-login.png). Styled with NativeWind.
import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Text, View, type TextInputInstance } from 'react-native';
import {
  AppHeader,
  applyServerError,
  Banner,
  Button,
  identifierSchema,
  normalizeIdentifier,
  PasswordField,
  Screen,
  TextField,
  TextLink,
} from '../../src/components/ui';
import { useAuth } from '../../src/hooks/useAuth';

const COPY = {
  title: 'Welcome back',
  subtitle: 'Log in to order from your favourite Borama restaurants.',
  identifier: 'Phone or email',
  forgot: 'Forgot password?',
  submit: 'Log in',
  footerPrompt: 'New here?',
  footerLink: 'Create account',
  invalidCredentials: 'Phone/email or password is incorrect',
};

const schema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, 'Enter your password'),
});
type FormValues = z.infer<typeof schema>;

export default function Login() {
  const { login } = useAuth();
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
      await login(normalizeIdentifier(identifier), password);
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
    <Screen scroll statusBarStyle="dark" header={<AppHeader />}>
      <View className="mb-6 gap-2">
        <Text className="font-poppins-bold text-[28px] leading-9 text-ink" accessibilityRole="header">
          {COPY.title}
        </Text>
        <Text className="font-poppins text-[15px] leading-[22px] text-ink-secondary">{COPY.subtitle}</Text>
      </View>

      <View className="gap-5">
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
              testID="login-identifier"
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
              testID="login-password"
            />
          )}
        />

        <TextLink
          label={COPY.forgot}
          onPress={() => router.push('/forgot-password')}
          className="self-end"
          testID="login-forgot"
        />

        {formError ? <Banner tone="error" message={formError} testID="login-error" /> : null}

        <Button title={COPY.submit} onPress={() => onSubmit()} loading={isSubmitting} testID="login-submit" />

        <View className="mt-2 flex-row flex-wrap items-center justify-center gap-1">
          <Text className="font-poppins text-[15px] leading-[22px] text-ink-secondary">{COPY.footerPrompt}</Text>
          <TextLink label={COPY.footerLink} onPress={() => router.replace('/register')} />
        </View>
      </View>
    </Screen>
  );
}
