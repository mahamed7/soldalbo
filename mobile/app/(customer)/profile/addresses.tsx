// C16 Saved addresses (UI_UX_GUIDE §7): address cards (label, district, landmark, street,
// Default badge) with Edit / Set as default / Delete (ConfirmDialog); Add address → C17 form.
// At most 10 addresses (server rule).
import { useState } from 'react';
import { router } from 'expo-router';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  Screen,
  TextLink,
  useToast,
} from '../../../src/components/ui';
import { OfflineBanner, errorMessage } from '../../../src/components/customer';
import { MAX_ADDRESSES } from '../../../src/api/profile';
import { useAddresses, useDeleteAddress, useUpdateAddress } from '../../../src/hooks/customer/useProfile';
import { colors, typography } from '../../../src/theme';
import type { Address } from '../../../src/types/api';

export default function Addresses() {
  const toast = useToast();
  const query = useAddresses();
  const remove = useDeleteAddress();
  const update = useUpdateAddress();
  const [toDelete, setToDelete] = useState<Address | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const addresses = query.data ?? [];
  const full = addresses.length >= MAX_ADDRESSES;

  const onRefresh = async () => {
    setRefreshing(true);
    await query.refetch().catch(() => {});
    setRefreshing(false);
  };

  const makeDefault = (a: Address) =>
    update.mutate(
      { id: a.id, body: { isDefault: true } },
      {
        onSuccess: () => toast.success(`${a.label} is now your default address`),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );

  const onDelete = () => {
    if (!toDelete) return;
    const label = toDelete.label;
    remove.mutate(toDelete.id, {
      onSuccess: () => {
        setToDelete(null);
        toast.success(`${label} deleted`);
      },
      onError: (err) => {
        setToDelete(null);
        toast.error(errorMessage(err));
      },
    });
  };

  const addButton = (
    <View className="gap-2">
      <Button
        title="Add address"
        leftIcon="add"
        onPress={() => router.push('/(customer)/profile/address-form')}
        disabled={full}
        testID="addresses-add"
      />
      {full ? (
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          You can save up to {MAX_ADDRESSES} addresses. Delete one to add another.
        </Text>
      ) : null}
    </View>
  );

  let empty;
  if (query.isPending) empty = <LoadingState variant="list" count={3} label="Loading addresses" />;
  else if (query.isError && !query.data)
    empty = <ErrorState error={query.error} onRetry={() => void query.refetch()} retrying={query.isRefetching} />;
  else
    empty = (
      <EmptyState
        icon="location-outline"
        title="No saved addresses"
        message="Save your home or work address to check out faster."
        testID="addresses-empty"
      />
    );

  return (
    <Screen
      header={<AppHeader title="Saved addresses" />}
      padded={false}
      keyboardAvoiding={false}
      footer={addresses.length > 0 || !query.isPending ? addButton : undefined}
    >
      <FlatList
        data={addresses}
        keyExtractor={(a) => a.id}
        contentContainerClassName="px-5 pt-2 pb-6 gap-3 grow"
        ListHeaderComponent={<OfflineBanner error={query.error} />}
        ListEmptyComponent={empty}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
        renderItem={({ item: a }) => (
          <Card testID={`address-${a.id}`}>
            <View className="flex-row items-start gap-3">
              <View className="flex-1 gap-0.5">
                <View className="flex-row flex-wrap items-center gap-2">
                  <Text style={[typography.h3, { color: colors.charcoal }]}>{a.label}</Text>
                  {a.isDefault ? <Badge label="Default" color="primaryText" soft="primarySoft" dot={false} /> : null}
                </View>
                <Text style={[typography.bodyMedium, { color: colors.charcoal }]}>
                  {a.district}
                  {a.city ? `, ${a.city}` : ''}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {[a.street, a.landmark].filter(Boolean).join(', ')}
                </Text>
                {a.notes ? (
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>{a.notes}</Text>
                ) : null}
              </View>
              <IconButton
                icon="trash-outline"
                color={colors.error}
                onPress={() => setToDelete(a)}
                accessibilityLabel={`Delete ${a.label} address`}
                testID={`address-${a.id}-delete`}
              />
            </View>
            <View className="mt-1 flex-row flex-wrap gap-4">
              <TextLink
                label="Edit"
                leftIcon="create-outline"
                onPress={() => router.push({ pathname: '/(customer)/profile/address-form', params: { id: a.id } })}
                accessibilityLabel={`Edit ${a.label} address`}
              />
              {!a.isDefault ? (
                <TextLink
                  label="Set as default"
                  onPress={() => makeDefault(a)}
                  disabled={update.isPending}
                  accessibilityLabel={`Set ${a.label} as default address`}
                />
              ) : null}
            </View>
          </Card>
        )}
      />
      <ConfirmDialog
        visible={toDelete !== null}
        title="Delete this address?"
        message={toDelete ? `${toDelete.label} · ${toDelete.district} will be removed from your saved addresses.` : undefined}
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onConfirm={onDelete}
        onCancel={() => setToDelete(null)}
        testID="address-delete-dialog"
      />
    </Screen>
  );
}
