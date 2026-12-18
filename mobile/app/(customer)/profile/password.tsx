// Change password (UI_UX_GUIDE C14 list): current password, new password (strength hint),
// confirm. A wrong current password comes back as 400 with a `currentPassword` detail.
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { View } from 'react-native';
import {
  AppHeader,
  applyServerError,
  Banner,
  Button,
  PasswordField,
  passwordSchema,
  PasswordStrengthHint,
  goBackOrHome,
  Screen,
  useToast,
} from '../../../src/components/ui';
import { useChangePassword } from '../../../src/hooks/customer/useProfile';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password different from the current one',
  });
type FormValues = z.infer<typeof schema>;
const FIELDS = ['currentPassword', 'newPassword', 'confirmPassword'] as const;

export default function ChangePassword() {
  const toast = useToast();
  const change = useChangePassword();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const newPassword = watch('newPassword');

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await change.mutateAsync({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      toast.success('Password changed. Other devices were signed out.');
      goBackOrHome();
    } catch (err) {
      setFormError(applyServerError(err, setError, { fields: FIELDS }));
    }
  });

  return (
    <Screen scroll header={<AppHeader title="Change password" />}>
      <View className="gap-5">
        <Controller
          control={control}
          name="currentPassword"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <PasswordField
              ref={ref}
              label="Current password"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.currentPassword?.message}
              autoComplete="current-password"
              textContentType="password"
              testID="password-current"
            />
          )}
        />
        <View className="gap-2">
          <Controller
            control={control}
            name="newPassword"
            render={({ field: { value, onChange, onBlur, ref } }) => (
              <PasswordField
                ref={ref}
                label="New password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.newPassword?.message}
                autoComplete="new-password"
                textContentType="newPassword"
                testID="password-new"
              />
            )}
          />
          <PasswordStrengthHint password={newPassword} />
        </View>
        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <PasswordField
              ref={ref}
              label="Confirm new password"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.confirmPassword?.message}
              autoComplete="new-password"
              textContentType="newPassword"
              testID="password-confirm"
            />
          )}
        />
        {formError ? <Banner tone="error" message={formError} testID="password-error" /> : null}
        <Button title="Change password" onPress={() => onSubmit()} loading={isSubmitting} testID="password-save" />
      </View>
    </Screen>
  );
}
