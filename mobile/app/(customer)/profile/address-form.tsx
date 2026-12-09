// C17 Address form (UI_UX_GUIDE §7): label chips Home/Work/Other, Borama district chips (or
// type another), landmark (required), street, notes, Set as default. `?id=` edits an address
// (with Delete); without it a new one is added (max 10). Checkout opens it with `?from=checkout`
// and selects the new address when the customer comes back.
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ScrollView, Text, View } from 'react-native';
import {
  AppHeader,
  applyServerError,
  Banner,
  Button,
  Chip,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  Screen,
  SwitchRow,
  TextArea,
  TextField,
  useToast,
} from '../../../src/components/ui';
import { ADDRESS_LABELS, BORAMA_DISTRICTS, errorMessage } from '../../../src/components/customer';
import { MAX_ADDRESSES } from '../../../src/api/profile';
import {
  useAddresses,
  useCreateAddress,
  useDeleteAddress,
  useUpdateAddress,
} from '../../../src/hooks/customer/useProfile';
import { colors, typography } from '../../../src/theme';
import type { Address } from '../../../src/types/api';

const OTHER = 'Other';

const schema = z
  .object({
    labelChoice: z.string(),
    customLabel: z.string().trim().max(30, 'At most 30 characters'),
    districtChoice: z.string(),
    customDistrict: z.string().trim().max(60, 'At most 60 characters'),
    landmark: z.string().trim().min(1, 'Add a landmark the driver can find').max(120, 'At most 120 characters'),
    street: z.string().trim().max(120, 'At most 120 characters'),
    notes: z.string().trim().max(200, 'At most 200 characters'),
    isDefault: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.labelChoice === OTHER && !v.customLabel) {
      ctx.addIssue({ code: 'custom', path: ['customLabel'], message: 'Name this address, e.g. "Mum\'s house"' });
    }
    if (!v.districtChoice) {
      ctx.addIssue({ code: 'custom', path: ['districtChoice'], message: 'Choose a district' });
    } else if (v.districtChoice === OTHER && !v.customDistrict) {
      ctx.addIssue({ code: 'custom', path: ['customDistrict'], message: 'Enter the district' });
    }
  });
type FormValues = z.infer<typeof schema>;
const FIELDS = ['customLabel', 'customDistrict', 'landmark', 'street', 'notes'] as const;

function toForm(a?: Address): FormValues {
  const presetLabel = a && (ADDRESS_LABELS as readonly string[]).includes(a.label) && a.label !== OTHER;
  const presetDistrict = a && (BORAMA_DISTRICTS as readonly string[]).includes(a.district);
  return {
    labelChoice: !a ? 'Home' : presetLabel ? a.label : OTHER,
    customLabel: a && !presetLabel ? a.label : '',
    districtChoice: !a ? '' : presetDistrict ? a.district : OTHER,
    customDistrict: a && !presetDistrict ? a.district : '',
    landmark: a?.landmark ?? '',
    street: a?.street ?? '',
    notes: a?.notes ?? '',
    isDefault: a?.isDefault ?? false,
  };
}

function SectionLabel({ children }: { children: string }) {
  return <Text style={[typography.label, { color: colors.charcoal }]}>{children}</Text>;
}

export default function AddressForm() {
  const { id } = useLocalSearchParams<{ id?: string; from?: string }>();
  const editing = Boolean(id);
  const toast = useToast();
  const addressesQuery = useAddresses();
  const create = useCreateAddress();
  const update = useUpdateAddress();
  const remove = useDeleteAddress();
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const existing = editing ? addressesQuery.data?.find((a) => a.id === id) : undefined;
  const count = addressesQuery.data?.length ?? 0;

  const {
    control,
    handleSubmit,
    setError,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: toForm(existing),
  });

  // The list may arrive after the first render when editing.
  useEffect(() => {
    if (existing) reset(toForm(existing));
  }, [existing, reset]);

  const labelChoice = watch('labelChoice');
  const districtChoice = watch('districtChoice');
  const title = editing ? 'Edit address' : 'Add address';

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    const body = {
      label: v.labelChoice === OTHER ? v.customLabel.trim() : v.labelChoice,
      district: v.districtChoice === OTHER ? v.customDistrict.trim() : v.districtChoice,
      landmark: v.landmark.trim(),
      city: 'Borama',
      isDefault: v.isDefault,
    };
    try {
      if (editing && id) {
        // '' clears street/notes on the server.
        await update.mutateAsync({ id, body: { ...body, street: v.street.trim(), notes: v.notes.trim() } });
        toast.success('Address saved');
      } else {
        await create.mutateAsync({
          ...body,
          ...(v.street.trim() ? { street: v.street.trim() } : {}),
          ...(v.notes.trim() ? { notes: v.notes.trim() } : {}),
        });
        toast.success('Address added');
      }
      router.back();
    } catch (err) {
      setFormError(
        applyServerError(err, setError, {
          fields: FIELDS,
          fieldMap: { label: 'customLabel', district: 'customDistrict' },
        }),
      );
    }
  });

  const onDelete = () => {
    if (!id) return;
    remove.mutate(id, {
      onSuccess: () => {
        setConfirmDelete(false);
        toast.success('Address deleted');
        router.back();
      },
      onError: (err) => {
        setConfirmDelete(false);
        toast.error(errorMessage(err));
      },
    });
  };

  if (editing && addressesQuery.isPending) {
    return (
      <Screen header={<AppHeader title={title} />}>
        <LoadingState variant="detail" label="Loading address" />
      </Screen>
    );
  }
  if (editing && !existing) {
    return (
      <Screen header={<AppHeader title={title} />}>
        <View className="flex-1 justify-center">
          <EmptyState
          icon="location-outline"
          title="Address not found"
          message="It may have been deleted."
          actionLabel="Back"
          onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }
  if (!editing && addressesQuery.data && count >= MAX_ADDRESSES) {
    return (
      <Screen header={<AppHeader title={title} />}>
        <View className="flex-1 justify-center">
          <EmptyState
          icon="location-outline"
          title={`You have ${MAX_ADDRESSES} addresses`}
          message="Delete one in Saved addresses to add another."
          actionLabel="Back"
          onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll header={<AppHeader title={title} />}>
      <View className="gap-5">
        <View className="gap-2">
          <SectionLabel>Label</SectionLabel>
          <Controller
            control={control}
            name="labelChoice"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel="Address label">
                {ADDRESS_LABELS.map((l) => (
                  <Chip
                    key={l}
                    label={l}
                    selected={value === l}
                    onPress={() => onChange(l)}
                    icon={l === 'Home' ? 'home-outline' : l === 'Work' ? 'briefcase-outline' : 'pricetag-outline'}
                  />
                ))}
              </View>
            )}
          />
          {labelChoice === OTHER ? (
            <Controller
              control={control}
              name="customLabel"
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <TextField
                  ref={ref}
                  placeholder="e.g. Mum's house"
                  accessibilityLabel="Address name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.customLabel?.message}
                  maxLength={30}
                  testID="address-custom-label"
                />
              )}
            />
          ) : null}
        </View>

        <View className="gap-2">
          <SectionLabel>District</SectionLabel>
          <Controller
            control={control}
            name="districtChoice"
            render={({ field: { value, onChange } }) => (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
                accessibilityLabel="District"
              >
                {[...BORAMA_DISTRICTS, OTHER].map((d) => (
                  <Chip key={d} label={d} selected={value === d} onPress={() => onChange(d)} />
                ))}
              </ScrollView>
            )}
          />
          {errors.districtChoice?.message ? (
            <Text style={[typography.caption, { color: colors.errorText }]} accessibilityRole="alert">
              {errors.districtChoice.message}
            </Text>
          ) : null}
          {districtChoice === OTHER ? (
            <Controller
              control={control}
              name="customDistrict"
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <TextField
                  ref={ref}
                  placeholder="District or neighbourhood"
                  accessibilityLabel="District name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.customDistrict?.message}
                  autoCapitalize="words"
                  maxLength={60}
                  testID="address-custom-district"
                />
              )}
            />
          ) : null}
        </View>

        <Controller
          control={control}
          name="landmark"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Landmark"
              placeholder="e.g. Near the main mosque"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.landmark?.message}
              helperText="Most Borama addresses are found by landmark."
              maxLength={120}
              testID="address-landmark"
            />
          )}
        />
        <Controller
          control={control}
          name="street"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Street (optional)"
              placeholder="e.g. Street 12"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.street?.message}
              maxLength={120}
              testID="address-street"
            />
          )}
        />
        <Controller
          control={control}
          name="notes"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextArea
              ref={ref}
              label="Notes for the restaurant (optional)"
              placeholder="e.g. Blue gate, second floor"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.notes?.message}
              maxLength={200}
              testID="address-notes"
            />
          )}
        />
        <Controller
          control={control}
          name="isDefault"
          render={({ field: { value, onChange } }) => (
            <SwitchRow
              title="Set as default"
              subtitle="Used first at checkout"
              value={value}
              onValueChange={onChange}
              icon="star-outline"
              testID="address-default"
            />
          )}
        />

        {formError ? <Banner tone="error" message={formError} testID="address-error" /> : null}
        <Button title={editing ? 'Save address' : 'Add address'} onPress={() => onSubmit()} loading={isSubmitting} testID="address-save" />
        {editing ? (
          <Button
            title="Delete address"
            variant="ghost"
            leftIcon="trash-outline"
            onPress={() => setConfirmDelete(true)}
            testID="address-delete"
          />
        ) : null}
      </View>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete this address?"
        message="It will be removed from your saved addresses."
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}
