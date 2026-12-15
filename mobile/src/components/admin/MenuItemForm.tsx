/**
 * MenuItemForm — A6 Add / Edit item: photo, name, description, price ($ → integer cents with
 * parseMoney), optional original price (must be higher: shows as a special offer), category,
 * availability. Server field errors land on the matching field.
 *
 * | Prop        | Type                                   | Default | Notes |
 * |-------------|----------------------------------------|---------|-------|
 * | item        | MenuItem                               | —       | Edit mode when given. |
 * | categories  | AdminCategory[]                        | —       | |
 * | initialCategoryId | string                           | —       | New items: preselected category. |
 * | onSubmit    | (body: MenuItemBody) => Promise<void>  | —       | Throw the AppError to show it on the form. |
 * | footer      | ReactNode                              | —       | Extra content under Save (Delete item). |
 */
import { useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { StyleSheet, Text, View } from 'react-native';
import type { AdminCategory, MenuItemBody } from '../../api/admin';
import type { MenuItem } from '../../types/api';
import { colors, spacing, typography } from '../../theme';
import { parseMoney } from '../../utils/formatMoney';
import {
  applyServerError,
  Banner,
  Button,
  Card,
  Chip,
  SwitchRow,
  TextArea,
  TextField,
} from '../ui';
import { ImagePickerField } from './ImagePickerField';

/** 1250 → "12.50" for the price inputs. */
export const centsToInput = (cents?: number | null) =>
  cents === undefined || cents === null ? '' : (cents / 100).toFixed(2);

const MIN_PRICE = 10; // cents, as the server
const MAX_PRICE = 100_000;

export const menuItemSchema = z
  .object({
    imageUrl: z.string(),
    name: z.string().trim().min(2, 'Name is too short').max(80, 'Name is too long'),
    description: z.string().trim().max(300, 'Description is too long'),
    price: z
      .string()
      .trim()
      .min(1, 'Enter a price')
      .refine((v) => parseMoney(v) !== null, 'Enter an amount like 5.00')
      .refine((v) => (parseMoney(v) ?? 0) >= MIN_PRICE, 'Price must be at least $0.10')
      .refine((v) => (parseMoney(v) ?? 0) <= MAX_PRICE, 'Price must be at most $1,000.00'),
    compareAt: z
      .string()
      .trim()
      .refine((v) => v === '' || parseMoney(v) !== null, 'Enter an amount like 6.50'),
    categoryId: z.string().min(1, 'Choose a category'),
    isAvailable: z.boolean(),
  })
  .superRefine((v, ctx) => {
    const price = parseMoney(v.price);
    const compare = v.compareAt === '' ? null : parseMoney(v.compareAt);
    if (price !== null && compare !== null && compare <= price) {
      ctx.addIssue({
        code: 'custom',
        path: ['compareAt'],
        message: 'Original price must be higher than the price',
      });
    }
  });

export type MenuItemFormValues = z.infer<typeof menuItemSchema>;

/** Form values → request body. Editing with an empty original price sends null to remove it. */
export function toMenuItemBody(v: MenuItemFormValues, editing: boolean): MenuItemBody {
  const compare = v.compareAt.trim() === '' ? null : parseMoney(v.compareAt);
  return {
    name: v.name.trim(),
    description: v.description.trim(),
    priceCents: parseMoney(v.price) ?? 0,
    ...(compare !== null ? { compareAtPriceCents: compare } : editing ? { compareAtPriceCents: null } : {}),
    categoryId: v.categoryId,
    imageUrl: v.imageUrl,
    isAvailable: v.isAvailable,
  };
}

export interface MenuItemFormProps {
  item?: MenuItem;
  categories: AdminCategory[];
  initialCategoryId?: string;
  onSubmit: (body: MenuItemBody) => Promise<void>;
  footer?: ReactNode;
}

const FIELDS = ['imageUrl', 'name', 'description', 'price', 'compareAt', 'categoryId'] as const;

export function MenuItemForm({ item, categories, initialCategoryId, onSubmit, footer }: MenuItemFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<MenuItemFormValues>({
    resolver: zodResolver(menuItemSchema),
    mode: 'onTouched',
    defaultValues: {
      imageUrl: item?.imageUrl ?? '',
      name: item?.name ?? '',
      description: item?.description ?? '',
      price: centsToInput(item?.priceCents),
      compareAt: centsToInput(item?.compareAtPriceCents),
      categoryId: item?.categoryId ?? initialCategoryId ?? categories[0]?.id ?? '',
      isAvailable: item?.isAvailable ?? true,
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(toMenuItemBody(values, Boolean(item)));
    } catch (err) {
      setFormError(
        applyServerError(err, setError, {
          fields: FIELDS,
          fieldMap: { priceCents: 'price', compareAtPriceCents: 'compareAt' },
        }),
      );
    }
  });

  return (
    <View style={styles.wrap}>
      <Card style={styles.card}>
        <Controller
          control={control}
          name="imageUrl"
          render={({ field: { value, onChange } }) => (
            <ImagePickerField
              label="Photo"
              value={value}
              onChange={onChange}
              icon="fast-food-outline"
              error={errors.imageUrl?.message}
              onUploadingChange={setUploading}
              testID="item-image"
            />
          )}
        />
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Name"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Bariis iskukaris"
              maxLength={80}
              error={errors.name?.message}
              testID="item-name"
            />
          )}
        />
        <Controller
          control={control}
          name="description"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextArea
              ref={ref}
              label="Description (optional)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="What is in it? Portion size?"
              maxLength={300}
              error={errors.description?.message}
              testID="item-description"
            />
          )}
        />
      </Card>

      <Card style={styles.card}>
        <Controller
          control={control}
          name="price"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Price ($)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="5.00"
              keyboardType="decimal-pad"
              left={<Text style={styles.dollar}>$</Text>}
              error={errors.price?.message}
              testID="item-price"
            />
          )}
        />
        <Controller
          control={control}
          name="compareAt"
          render={({ field: { value, onChange, onBlur, ref } }) => (
            <TextField
              ref={ref}
              label="Original price ($, optional)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="6.50"
              keyboardType="decimal-pad"
              left={<Text style={styles.dollar}>$</Text>}
              helperText="Shows the item as a special offer. Must be higher than the price."
              error={errors.compareAt?.message}
              testID="item-compare"
            />
          )}
        />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.label}>Category</Text>
        <Controller
          control={control}
          name="categoryId"
          render={({ field: { value, onChange } }) => (
            <View style={styles.chips} accessibilityRole="radiogroup">
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  selected={value === c.id}
                  onPress={() => onChange(c.id)}
                  testID={`item-category-${c.id}`}
                />
              ))}
            </View>
          )}
        />
        {errors.categoryId?.message ? <Text style={styles.error}>{errors.categoryId.message}</Text> : null}
        <Controller
          control={control}
          name="isAvailable"
          render={({ field: { value, onChange } }) => (
            <SwitchRow
              title="Available"
              subtitle={value ? 'Customers can order it' : 'Hidden from ordering (shown as unavailable)'}
              value={value}
              onValueChange={onChange}
              testID="item-available"
            />
          )}
        />
      </Card>

      {formError ? <Banner tone="error" message={formError} testID="item-form-error" /> : null}

      <Button
        title={item ? 'Save changes' : 'Add item'}
        onPress={() => submit()}
        loading={isSubmitting}
        disabled={uploading || (Boolean(item) && !isDirty)}
        testID="item-save"
      />
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  card: { gap: spacing.md },
  label: { ...typography.label, color: colors.charcoal },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  dollar: { ...typography.bodyMedium, color: colors.textSecondary, marginRight: spacing.xs },
  error: { ...typography.caption, color: colors.errorText },
});
