/**
 * A10 Restaurant settings sections. Each section is its own form with its own Save, because each
 * maps to one endpoint (API_DOCUMENTATION §6.6). Server `details` paths are mapped onto fields.
 *
 * - ProfileSection        → PATCH /admin/restaurant (photos, name, description, cuisines, contact, address)
 * - HoursSection          → PATCH /admin/restaurant { openingHours }
 * - FulfillmentSection    → PATCH /admin/restaurant/fulfillment
 * - PaymentMethodsSection → PATCH /admin/restaurant/payment-methods (at least one stays enabled)
 *
 * Every section takes `restaurant: Restaurant` and shows its own toast on success.
 */
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { StyleSheet, Text, View } from 'react-native';
import { AppError } from '../../api/client';
import { CUISINES } from '../../constants/cuisines';
import {
  useUpdateFulfillment,
  useUpdatePaymentMethods,
  useUpdateRestaurant,
} from '../../hooks/admin/useRestaurantSettings';
import type { Restaurant } from '../../types/api';
import { colors, spacing, typography } from '../../theme';
import { parseMoney } from '../../utils/formatMoney';
import { normalizePhone } from '../../utils/phone';
import {
  applyServerError,
  Banner,
  Button,
  Card,
  Chip,
  isValidEmail,
  PhoneField,
  phoneSchema,
  SwitchRow,
  TextArea,
  TextField,
  useToast,
} from '../ui';
import { HoursEditor, normalizeHours, validateHours, type HoursErrors, type OpeningHourInput } from './HoursEditor';
import { ImagePickerField } from './ImagePickerField';
import { centsToInput } from './MenuItemForm';

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {children}
    </Card>
  );
}

/** "+252634000001" → "63 400 0001"-style local part for PhoneField. */
const localPhone = (phone?: string) => (phone ? phone.replace(/^\+252/, '') : '');

const money = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || parseMoney(v) !== null, `${label}: enter an amount like 1.00`);

// ─── Profile ────────────────────────────────────────────────────────────────

const profileSchema = z.object({
  coverImageUrl: z.string(),
  logoUrl: z.string(),
  name: z.string().trim().min(2, 'Name is too short').max(80, 'Name is too long'),
  description: z.string().trim().max(500, 'Description is too long'),
  cuisines: z.array(z.string()).min(1, 'Choose at least one cuisine').max(3, 'Choose at most 3 cuisines'),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || isValidEmail(v), 'Enter a valid email'),
  city: z.string().trim().min(1, 'City is required').max(60),
  district: z.string().trim().max(60),
  street: z.string().trim().max(120),
  landmark: z.string().trim().max(120),
});
type ProfileValues = z.infer<typeof profileSchema>;
const PROFILE_FIELDS = [
  'coverImageUrl',
  'logoUrl',
  'name',
  'description',
  'cuisines',
  'phone',
  'email',
  'city',
  'district',
  'street',
  'landmark',
] as const;

export function ProfileSection({ restaurant }: { restaurant: Restaurant }) {
  const toast = useToast();
  const update = useUpdateRestaurant();
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onTouched',
    defaultValues: {
      coverImageUrl: restaurant.coverImageUrl ?? '',
      logoUrl: restaurant.logoUrl ?? '',
      name: restaurant.name,
      description: restaurant.description ?? '',
      cuisines: restaurant.cuisines ?? [],
      phone: localPhone(restaurant.phone),
      email: restaurant.email ?? '',
      city: restaurant.address.city ?? 'Borama',
      district: restaurant.address.district ?? '',
      street: restaurant.address.street ?? '',
      landmark: restaurant.address.landmark ?? '',
    },
  });

  const submit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        coverImageUrl: v.coverImageUrl,
        logoUrl: v.logoUrl,
        name: v.name.trim(),
        description: v.description.trim(),
        cuisines: v.cuisines,
        phone: normalizePhone(v.phone) ?? v.phone,
        email: v.email.trim().toLowerCase(),
        address: {
          city: v.city.trim(),
          district: v.district.trim(),
          street: v.street.trim(),
          landmark: v.landmark.trim(),
        },
      });
      reset(v);
      toast.success('Restaurant profile saved');
    } catch (err) {
      setFormError(
        applyServerError(err, setError, {
          fields: PROFILE_FIELDS,
          fieldMap: {
            'address.city': 'city',
            'address.district': 'district',
            'address.street': 'street',
            'address.landmark': 'landmark',
          },
        }),
      );
    }
  });

  const text = (
    name: 'name' | 'email' | 'city' | 'district' | 'street' | 'landmark',
    label: string,
    extra: Partial<ComponentProps<typeof TextField>> = {},
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur, ref } }) => (
        <TextField
          ref={ref}
          label={label}
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          error={errors[name]?.message}
          testID={`restaurant-${name}`}
          {...extra}
        />
      )}
    />
  );

  return (
    <Section title="Profile" subtitle="What customers see on your restaurant page">
      <Controller
        control={control}
        name="coverImageUrl"
        render={({ field: { value, onChange } }) => (
          <ImagePickerField
            label="Cover photo (16:9)"
            value={value}
            onChange={onChange}
            aspect={[16, 9]}
            icon="image-outline"
            error={errors.coverImageUrl?.message}
            onUploadingChange={setUploading}
            testID="restaurant-cover"
          />
        )}
      />
      <Controller
        control={control}
        name="logoUrl"
        render={({ field: { value, onChange } }) => (
          <ImagePickerField
            label="Logo"
            value={value}
            onChange={onChange}
            icon="storefront-outline"
            error={errors.logoUrl?.message}
            onUploadingChange={setUploading}
            testID="restaurant-logo"
          />
        )}
      />
      {text('name', 'Restaurant name', { maxLength: 80 })}
      <Controller
        control={control}
        name="description"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <TextArea
            ref={ref}
            label="Description"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            maxLength={500}
            error={errors.description?.message}
          />
        )}
      />
      <View style={styles.field}>
        <Text style={styles.label}>Cuisines (1–3)</Text>
        <Controller
          control={control}
          name="cuisines"
          render={({ field: { value, onChange } }) => (
            <View style={styles.chips}>
              {CUISINES.map((c) => {
                const selected = value.includes(c.key);
                return (
                  <Chip
                    key={c.key}
                    label={c.label}
                    selected={selected}
                    disabled={!selected && value.length >= 3}
                    onPress={() =>
                      onChange(selected ? value.filter((k) => k !== c.key) : [...value, c.key])
                    }
                  />
                );
              })}
            </View>
          )}
        />
        {errors.cuisines?.message ? <Text style={styles.error}>{errors.cuisines.message}</Text> : null}
      </View>

      <Text style={styles.sub}>Contact</Text>
      <Controller
        control={control}
        name="phone"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <PhoneField
            ref={ref}
            label="Restaurant phone"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.phone?.message}
            testID="restaurant-phone"
          />
        )}
      />
      {text('email', 'Email (optional)', {
        keyboardType: 'email-address',
        autoCapitalize: 'none',
        autoCorrect: false,
      })}

      <Text style={styles.sub}>Address</Text>
      {text('city', 'City')}
      {text('district', 'District', { placeholder: 'e.g. Sheikh Osman' })}
      {text('street', 'Street (optional)')}
      {text('landmark', 'Landmark', { placeholder: 'e.g. Near the main mosque' })}

      {formError ? <Banner tone="error" message={formError} /> : null}
      <Button
        title="Save profile"
        onPress={() => submit()}
        loading={isSubmitting}
        disabled={!isDirty || uploading}
        testID="restaurant-profile-save"
      />
    </Section>
  );
}

// ─── Opening hours ──────────────────────────────────────────────────────────

/** Server details like "openingHours.3.open" → { 3: { open } } (index = day after sorting). */
export function hoursErrorsFrom(err: unknown): HoursErrors {
  const out: HoursErrors = {};
  if (!(err instanceof AppError)) return out;
  for (const d of err.details ?? []) {
    const m = /^openingHours\.(\d)\.(open|close)$/.exec(d.path);
    if (m) out[Number(m[1])] = { ...out[Number(m[1])], [m[2]]: d.message };
  }
  return out;
}

export function HoursSection({ restaurant }: { restaurant: Restaurant }) {
  const toast = useToast();
  const update = useUpdateRestaurant();
  const [hours, setHours] = useState<OpeningHourInput[]>(() => normalizeHours(restaurant.openingHours));
  const [errors, setErrors] = useState<HoursErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const save = async () => {
    setFormError(null);
    const local = validateHours(hours);
    setErrors(local);
    if (Object.keys(local).length) return;
    try {
      await update.mutateAsync({
        openingHours: hours.map((h) =>
          h.closed ? { day: h.day, closed: true } : { day: h.day, open: h.open, close: h.close, closed: false },
        ),
      });
      setDirty(false);
      toast.success('Opening hours saved');
    } catch (err) {
      const fieldErrors = hoursErrorsFrom(err);
      setErrors(fieldErrors);
      if (!Object.keys(fieldErrors).length) {
        setFormError(err instanceof Error ? err.message : 'Could not save. Try again.');
      }
    }
  };

  return (
    <Section title="Opening hours" subtitle="24-hour times. A closing time before the opening time means after midnight.">
      <HoursEditor
        value={hours}
        onChange={(next) => {
          setHours(next);
          setDirty(true);
        }}
        errors={errors}
        disabled={update.isPending}
      />
      {formError ? <Banner tone="error" message={formError} /> : null}
      <Button
        title="Save hours"
        onPress={save}
        loading={update.isPending}
        disabled={!dirty}
        testID="restaurant-hours-save"
      />
    </Section>
  );
}

// ─── Fulfilment ─────────────────────────────────────────────────────────────

const fulfillmentSchema = z
  .object({
    pickupEnabled: z.boolean(),
    deliveryEnabled: z.boolean(),
    deliveryFee: money('Delivery fee'),
    minOrder: money('Minimum order'),
    deliveryAreaNote: z.string().trim().max(200, 'At most 200 characters'),
    avgPrepMinutes: z
      .string()
      .trim()
      .refine((v) => /^\d+$/.test(v) && Number(v) >= 5 && Number(v) <= 120, 'Between 5 and 120 minutes'),
  })
  .superRefine((v, ctx) => {
    if (!v.pickupEnabled && !v.deliveryEnabled) {
      ctx.addIssue({ code: 'custom', path: ['deliveryEnabled'], message: 'Offer pickup, delivery or both' });
    }
  });
type FulfillmentValues = z.infer<typeof fulfillmentSchema>;

export function FulfillmentSection({ restaurant }: { restaurant: Restaurant }) {
  const toast = useToast();
  const update = useUpdateFulfillment();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FulfillmentValues>({
    resolver: zodResolver(fulfillmentSchema),
    mode: 'onTouched',
    defaultValues: {
      pickupEnabled: restaurant.pickupEnabled,
      deliveryEnabled: restaurant.deliveryEnabled,
      deliveryFee: centsToInput(restaurant.deliveryFeeCents ?? 0),
      minOrder: centsToInput(restaurant.minOrderCents ?? 0),
      deliveryAreaNote: restaurant.deliveryAreaNote ?? '',
      avgPrepMinutes: String(restaurant.avgPrepMinutes ?? 20),
    },
  });
  const delivery = watch('deliveryEnabled');

  const submit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        pickupEnabled: v.pickupEnabled,
        deliveryEnabled: v.deliveryEnabled,
        deliveryFeeCents: v.deliveryFee === '' ? 0 : (parseMoney(v.deliveryFee) ?? 0),
        minOrderCents: v.minOrder === '' ? 0 : (parseMoney(v.minOrder) ?? 0),
        deliveryAreaNote: v.deliveryAreaNote.trim(),
        avgPrepMinutes: Number(v.avgPrepMinutes),
      });
      reset(v);
      toast.success('Fulfilment saved');
    } catch (err) {
      setFormError(
        applyServerError(err, setError, {
          fields: ['pickupEnabled', 'deliveryEnabled', 'deliveryFee', 'minOrder', 'deliveryAreaNote', 'avgPrepMinutes'],
          fieldMap: {
            deliveryFeeCents: 'deliveryFee',
            minOrderCents: 'minOrder',
            fulfillment: 'deliveryEnabled',
          },
        }),
      );
    }
  });

  return (
    <Section title="Fulfilment" subtitle="How customers get their food">
      <Controller
        control={control}
        name="pickupEnabled"
        render={({ field: { value, onChange } }) => (
          <SwitchRow title="Pickup" subtitle="Customers collect at the restaurant" icon="storefront-outline" value={value} onValueChange={onChange} testID="restaurant-pickup" />
        )}
      />
      <Controller
        control={control}
        name="deliveryEnabled"
        render={({ field: { value, onChange } }) => (
          <SwitchRow title="Delivery" subtitle="You arrange the delivery" icon="bicycle-outline" value={value} onValueChange={onChange} testID="restaurant-delivery" />
        )}
      />
      {errors.deliveryEnabled?.message ? <Text style={styles.error}>{errors.deliveryEnabled.message}</Text> : null}
      <View style={styles.row}>
        <Controller
          control={control}
          name="deliveryFee"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Delivery fee ($)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="decimal-pad"
              placeholder="1.00"
              disabled={!delivery}
              error={errors.deliveryFee?.message}
              containerStyle={styles.flex}
            />
          )}
        />
        <Controller
          control={control}
          name="minOrder"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Minimum order ($)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="decimal-pad"
              placeholder="0.00"
              error={errors.minOrder?.message}
              containerStyle={styles.flex}
            />
          )}
        />
      </View>
      <Controller
        control={control}
        name="avgPrepMinutes"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <TextField
            ref={ref}
            label="Usual preparation time (minutes)"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            keyboardType="number-pad"
            maxLength={3}
            helperText="Preselected when you accept an order"
            error={errors.avgPrepMinutes?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="deliveryAreaNote"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <TextArea
            ref={ref}
            label="Delivery area note (optional)"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            maxLength={200}
            placeholder="e.g. We deliver within 5 km of Sheikh Osman"
            error={errors.deliveryAreaNote?.message}
          />
        )}
      />
      {formError ? <Banner tone="error" message={formError} /> : null}
      <Button title="Save fulfilment" onPress={() => submit()} loading={isSubmitting} disabled={!isDirty} testID="restaurant-fulfilment-save" />
    </Section>
  );
}

// ─── Payment methods ────────────────────────────────────────────────────────

const merchant = z.string().trim().max(20, 'At most 20 characters');

export const paymentMethodsSchema = z
  .object({
    zaadEnabled: z.boolean(),
    zaadNumber: merchant,
    edahabEnabled: z.boolean(),
    edahabNumber: merchant,
    cashEnabled: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.zaadEnabled && !v.edahabEnabled && !v.cashEnabled) {
      ctx.addIssue({ code: 'custom', path: ['cashEnabled'], message: 'Keep at least one payment method on' });
    }
    if (v.zaadEnabled && !v.zaadNumber) {
      ctx.addIssue({ code: 'custom', path: ['zaadNumber'], message: 'Enter your ZAAD merchant number' });
    }
    if (v.edahabEnabled && !v.edahabNumber) {
      ctx.addIssue({ code: 'custom', path: ['edahabNumber'], message: 'Enter your eDahab merchant number' });
    }
  });
type PaymentValues = z.infer<typeof paymentMethodsSchema>;

export function PaymentMethodsSection({ restaurant }: { restaurant: Restaurant }) {
  const toast = useToast();
  const update = useUpdatePaymentMethods();
  const [formError, setFormError] = useState<string | null>(null);
  const pm = restaurant.paymentMethods;
  const {
    control,
    handleSubmit,
    setError,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PaymentValues>({
    resolver: zodResolver(paymentMethodsSchema),
    mode: 'onTouched',
    defaultValues: {
      zaadEnabled: pm.zaad.enabled,
      zaadNumber: pm.zaad.merchantNumber ?? '',
      edahabEnabled: pm.edahab.enabled,
      edahabNumber: pm.edahab.merchantNumber ?? '',
      cashEnabled: pm.cash.enabled,
    },
  });
  const [zaadOn, edahabOn] = watch(['zaadEnabled', 'edahabEnabled']);

  const submit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        zaad: { enabled: v.zaadEnabled, merchantNumber: v.zaadNumber.trim() },
        edahab: { enabled: v.edahabEnabled, merchantNumber: v.edahabNumber.trim() },
        cash: { enabled: v.cashEnabled },
      });
      reset(v);
      toast.success('Payment methods saved');
    } catch (err) {
      setFormError(
        applyServerError(err, setError, {
          fields: ['zaadNumber', 'edahabNumber', 'cashEnabled'],
          fieldMap: {
            'zaad.merchantNumber': 'zaadNumber',
            'edahab.merchantNumber': 'edahabNumber',
            'paymentMethods.zaad.merchantNumber': 'zaadNumber',
            'paymentMethods.edahab.merchantNumber': 'edahabNumber',
            paymentMethods: 'cashEnabled',
          },
        }),
      );
    }
  });

  const numberField = (name: 'zaadNumber' | 'edahabNumber', label: string) => (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur, ref } }) => (
        <TextField
          ref={ref}
          label={label}
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          keyboardType="phone-pad"
          maxLength={20}
          helperText="The public number customers send money to"
          error={errors[name]?.message}
          testID={`restaurant-${name}`}
        />
      )}
    />
  );

  return (
    <Section
      title="Payment methods"
      subtitle="Customers pay you directly. You confirm each ZAAD/eDahab reference by hand."
    >
      <Controller
        control={control}
        name="zaadEnabled"
        render={({ field: { value, onChange } }) => (
          <SwitchRow title="ZAAD" icon="phone-portrait-outline" value={value} onValueChange={onChange} testID="restaurant-zaad" />
        )}
      />
      {zaadOn ? numberField('zaadNumber', 'ZAAD merchant number') : null}
      <Controller
        control={control}
        name="edahabEnabled"
        render={({ field: { value, onChange } }) => (
          <SwitchRow title="eDahab" icon="phone-portrait-outline" value={value} onValueChange={onChange} testID="restaurant-edahab" />
        )}
      />
      {edahabOn ? numberField('edahabNumber', 'eDahab merchant number') : null}
      <Controller
        control={control}
        name="cashEnabled"
        render={({ field: { value, onChange } }) => (
          <SwitchRow
            title="Cash"
            subtitle="Paid on pickup or delivery"
            icon="cash-outline"
            value={value}
            onValueChange={onChange}
            testID="restaurant-cash"
          />
        )}
      />
      {errors.cashEnabled?.message ? <Text style={styles.error}>{errors.cashEnabled.message}</Text> : null}
      {formError ? <Banner tone="error" message={formError} /> : null}
      <Button title="Save payment methods" onPress={() => submit()} loading={isSubmitting} disabled={!isDirty} testID="restaurant-payments-save" />
    </Section>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: spacing.md },
  head: { gap: 2 },
  title: { ...typography.h3, color: colors.charcoal },
  subtitle: { ...typography.caption, color: colors.textSecondary },
  sub: { ...typography.bodyMedium, color: colors.charcoal, marginTop: spacing.xs },
  field: { gap: spacing.xs },
  label: { ...typography.label, color: colors.charcoal },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  error: { ...typography.caption, color: colors.errorText },
  row: { flexDirection: 'row', gap: spacing.sm },
});
