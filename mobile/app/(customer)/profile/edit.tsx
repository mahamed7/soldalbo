// C15 Edit profile (UI_UX_GUIDE §7): name, phone, email (optional), Save.
// A phone/email that belongs to another account comes back as 409 with field details.
import { useState } from 'react';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { View } from 'react-native';
import {
  AppHeader,
  applyServerError,
  Banner,
  Button,
  isValidEmail,
  PhoneField,
  phoneSchema,
  Screen,
  TextField,
  useToast,
} from '../../../src/components/ui';
import { useUpdateProfile } from '../../../src/hooks/customer/useProfile';
import { useAuth } from '../../../src/hooks/useAuth';
import { normalizePhone } from '../../../src/utils/phone';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your full name').min(2, 'Name is too short').max(60, 'Name is too long'),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .max(120, 'Email is too long')
    .refine((v) => v === '' || isValidEmail(v), 'Enter a valid email'),
});
type FormValues = z.infer<typeof schema>;
const FIELDS = ['name', 'phone', 'email'] as const;

export default function EditProfile() {
  const { user } = useAuth();
  const toast = useToast();
  const update = useUpdateProfile();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      name: user?.name ?? '',
      phone: (user?.phone ?? '').replace(/^\+252/, ''),
      email: user?.email ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        name: values.name.trim(),
        phone: normalizePhone(values.phone) ?? values.phone,
        // '' removes the email on the server.
        email: values.email.trim() ? values.email.trim().toLowerCase() : user?.email ? null : undefined,
      });
      toast.success('Profile updated');
      router.back();
    } catch (err) {
      setFormError(applyServerError(err, setError, { fields: FIELDS }));
    }
  });

  return (
    <Screen scroll header={<AppHeader title="Edit profile" />}>
      <View className="gap-5">
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Full name"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.name?.message}
              autoCapitalize="words"
              autoComplete="name"
              testID="edit-name"
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <PhoneField
              ref={ref}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.phone?.message}
              testID="edit-phone"
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Email (optional)"
              placeholder="you@example.com"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              helperText="Leave empty to remove your email."
              testID="edit-email"
            />
          )}
        />
        {formError ? <Banner tone="error" message={formError} testID="edit-error" /> : null}
        <Button
          title="Save"
          onPress={() => onSubmit()}
          loading={isSubmitting}
          disabled={!isDirty}
          testID="edit-save"
        />
      </View>
    </Screen>
  );
}
