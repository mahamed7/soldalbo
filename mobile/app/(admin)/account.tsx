// A13 Admin profile (UI_UX_GUIDE §8): name, phone, email; change password; log out.
// Layout/spacing use NativeWind className; text uses theme typography.
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Text, View } from 'react-native';
import {
  applyServerError,
  AppHeader,
  Avatar,
  Banner,
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  isValidEmail,
  LoadingState,
  PasswordField,
  PasswordStrengthHint,
  passwordSchema,
  PhoneField,
  phoneSchema,
  Screen,
  TextField,
  useToast,
} from '../../src/components/ui';
import { useAdminProfile, useChangeAdminPassword, useUpdateAdminProfile } from '../../src/hooks/admin';
import { useAuth } from '../../src/hooks/useAuth';
import type { User } from '../../src/types/api';
import { colors, layout, typography } from '../../src/theme';
import { normalizePhone } from '../../src/utils/phone';

const titleStyle = [typography.h3, { color: colors.charcoal }];
const captionStyle = [typography.caption, { color: colors.textSecondary }];

export default function AdminProfileScreen() {
  const profile = useAdminProfile();
  const { logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const header = <AppHeader variant="admin" safeTop title="Profile" />;

  return (
    <Screen
      scroll
      edges={['bottom', 'left', 'right']}
      header={header}
      statusBarStyle="light"
      contentContainerStyle={{ gap: layout.sectionGap }}
      testID="admin-profile"
    >
      {profile.isPending ? (
        <LoadingState variant="detail" label="Loading profile" />
      ) : !profile.data ? (
        <ErrorState error={profile.error} onRetry={() => profile.refetch()} retrying={profile.isRefetching} />
      ) : (
        <>
          <View className="flex-row items-center gap-4">
            <Avatar name={profile.data.user.name} size={56} tone="primary" />
            <View className="flex-1">
              <Text style={titleStyle} numberOfLines={1}>
                {profile.data.user.name}
              </Text>
              <Text style={captionStyle} numberOfLines={1}>
                Admin · {profile.data.restaurant.name}
              </Text>
            </View>
          </View>
          <DetailsForm key={profile.data.user.id} user={profile.data.user} />
          <PasswordForm />
          <Button
            title="Log out"
            variant="outline"
            leftIcon="log-out-outline"
            onPress={() => setConfirmLogout(true)}
            testID="profile-logout"
          />
        </>
      )}
      <ConfirmDialog
        visible={confirmLogout}
        title="Log out?"
        message="You will stop seeing new orders on this phone until you sign in again."
        confirmLabel="Log out"
        tone="danger"
        loading={loggingOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          // The (admin) guard shows the admin login once the session is gone.
          await logout();
        }}
        testID="profile-logout-dialog"
      />
    </Screen>
  );
}

// ─── Details ────────────────────────────────────────────────────────────────

const detailsSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(60, 'Name is too long'),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || isValidEmail(v), 'Enter a valid email'),
});
type DetailsValues = z.infer<typeof detailsSchema>;

function DetailsForm({ user }: { user: User }) {
  const toast = useToast();
  const update = useUpdateAdminProfile();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<DetailsValues>({
    resolver: zodResolver(detailsSchema),
    mode: 'onTouched',
    defaultValues: {
      name: user.name,
      phone: user.phone.replace(/^\+252/, ''),
      email: user.email ?? '',
    },
  });

  const submit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        name: v.name.trim(),
        phone: normalizePhone(v.phone) ?? v.phone,
        email: v.email.trim().toLowerCase(),
      });
      reset(v);
      toast.success('Profile saved');
    } catch (err) {
      setFormError(applyServerError(err, setError, { fields: ['name', 'phone', 'email'] }));
    }
  });

  return (
    <Card>
      <View className="gap-4">
        <Text style={titleStyle} accessibilityRole="header">
          Your details
        </Text>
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
              autoComplete="name"
              error={errors.name?.message}
              testID="profile-name"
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
              testID="profile-phone"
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
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              error={errors.email?.message}
              testID="profile-email"
            />
          )}
        />
        {formError ? <Banner tone="error" message={formError} /> : null}
        <Button
          title="Save details"
          onPress={() => submit()}
          loading={isSubmitting}
          disabled={!isDirty}
          testID="profile-save"
        />
      </View>
    </Card>
  );
}

// ─── Password ───────────────────────────────────────────────────────────────

const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Repeat the new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
type PasswordValues = z.infer<typeof passwordFormSchema>;

function PasswordForm() {
  const toast = useToast();
  const change = useChangeAdminPassword();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordFormSchema),
    mode: 'onTouched',
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const newPassword = watch('newPassword');

  const submit = handleSubmit(async ({ currentPassword, newPassword: next }) => {
    setFormError(null);
    try {
      await change.mutateAsync({ currentPassword, newPassword: next });
      reset();
      toast.success('Password changed. Other devices were signed out.');
    } catch (err) {
      setFormError(
        applyServerError(err, setError, { fields: ['currentPassword', 'newPassword', 'confirmPassword'] }),
      );
    }
  });

  return (
    <Card>
      <View className="gap-4">
        <Text style={titleStyle} accessibilityRole="header">
          Change password
        </Text>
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
              testID="profile-current-password"
            />
          )}
        />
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
              textContentType="newPassword"
              autoComplete="new-password"
              error={errors.newPassword?.message}
              testID="profile-new-password"
            />
          )}
        />
        <PasswordStrengthHint password={newPassword} />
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
              textContentType="newPassword"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              testID="profile-confirm-password"
            />
          )}
        />
        {formError ? <Banner tone="error" message={formError} /> : null}
        <Button
          title="Change password"
          variant="secondary"
          onPress={() => submit()}
          loading={isSubmitting}
          testID="profile-password-save"
        />
      </View>
    </Card>
  );
}
