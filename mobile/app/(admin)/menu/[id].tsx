// A6 Edit item (UI_UX_GUIDE §8): same form as Add, plus "Delete item" (soft delete, ConfirmDialog).
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { AppError } from '../../../src/api/client';
import { MenuItemForm } from '../../../src/components/admin';
import {
  AppHeader,
  ConfirmDialog,
  ErrorState,
  goBackOrHome,
  LoadingState,
  Screen,
  useToast,
} from '../../../src/components/ui';
import { colors, layout, spacing, typography } from '../../../src/theme';
import { useCategories, useDeleteMenuItem, useMenuItem, useSaveMenuItem } from '../../../src/hooks/admin';
import { Pressable } from '../../../src/components/ui/Pressable';

export default function EditMenuItem() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const item = useMenuItem(id);
  const categories = useCategories();
  const save = useSaveMenuItem(id);
  const remove = useDeleteMenuItem();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const header = <AppHeader variant="admin" safeTop title="Edit item" />;
  const loading = (item.isPending && !item.data) || categories.isPending;
  const error = item.error ?? categories.error;
  const notFound = item.error instanceof AppError && item.error.status === 404;

  const onDelete = () =>
    remove.mutate(id, {
      onSuccess: () => {
        setConfirmDelete(false);
        toast.success(`${item.data?.name ?? 'Item'} deleted`);
        goBackOrHome();
      },
      onError: (err) => {
        setConfirmDelete(false);
        toast.error(err.message || 'Could not delete the item. Try again.');
      },
    });

  return (
    <Screen scroll edges={['bottom', 'left', 'right']} header={header} statusBarStyle="light" testID="admin-edit-item">
      {loading ? (
        <LoadingState variant="detail" label="Loading item" />
      ) : !item.data || !categories.data ? (
        <ErrorState
          title={notFound ? 'Item not found' : undefined}
          message={notFound ? 'It may have been deleted.' : undefined}
          error={error}
          onRetry={
            notFound
              ? undefined
              : () => {
                  void item.refetch();
                  void categories.refetch();
                }
          }
        />
      ) : (
        <MenuItemForm
          // Remount when the saved copy arrives so the form starts from the server's values.
          key={item.data.id}
          item={item.data}
          categories={categories.data}
          onSubmit={async (body) => {
            await save.mutateAsync(body);
            toast.success('Changes saved');
            goBackOrHome();
          }}
          footer={
            <Pressable
              onPress={() => setConfirmDelete(true)}
              accessibilityRole="button"
              accessibilityLabel="Delete item"
              style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
              testID="item-delete"
            >
              <Ionicons name="trash-outline" size={20} color={colors.errorText} />
              <Text style={styles.deleteText}>Delete item</Text>
            </Pressable>
          }
        />
      )}
      <ConfirmDialog
        visible={confirmDelete}
        title={`Delete ${item.data?.name ?? 'this item'}?`}
        message="It disappears from your menu. Past orders keep their copy of it."
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={onDelete}
        testID="delete-item-dialog"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  delete: {
    minHeight: layout.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  pressed: { opacity: 0.6 },
  deleteText: { ...typography.button, color: colors.errorText },
});
