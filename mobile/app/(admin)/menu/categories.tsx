// A7 Manage categories (UI_UX_GUIDE §8): add, rename, reorder (up/down → sortOrder), delete
// (409 while it still has items → "Move or delete its items first").
import { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import type { AdminCategory } from '../../../src/api/admin';
import { AppError } from '../../../src/api/client';
import { detailFor } from '../../../src/components/admin';
import {
  AppHeader,
  Button,
  Card,
  ConfirmDialog,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  Screen,
  TextField,
  useToast,
} from '../../../src/components/ui';
import { moveCategory, useCategories, useCategoryMutations } from '../../../src/hooks/admin';
import { colors, layout, spacing, typography } from '../../../src/theme';

const MAX_NAME = 40;

export default function CategoriesScreen() {
  const toast = useToast();
  const categories = useCategories();
  const { create, rename, remove, reorder } = useCategoryMutations();
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState<AdminCategory | null>(null);
  const [newName, setNewName] = useState('');
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const openRename = (category: AdminCategory) => {
    setRenaming(category);
    setNewName(category.name);
    rename.reset();
  };

  const list = categories.data ?? [];

  const onAdd = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    create.mutate(
      { name: trimmed, sortOrder: list.length },
      {
        onSuccess: (c) => {
          setName('');
          toast.success(`${c.name} added`);
        },
      },
    );
  };

  const onMove = (index: number, delta: -1 | 1) => {
    const next = moveCategory(list, index, delta);
    if (next === list) return;
    reorder.mutate(next, {
      onError: (err) => toast.error(err.message || 'Could not save the new order. Try again.'),
    });
  };

  const onRename = () => {
    if (!renaming) return;
    rename.mutate(
      { id: renaming.id, name: newName.trim() },
      {
        onSuccess: () => {
          setRenaming(null);
          toast.success('Category renamed');
        },
      },
    );
  };

  const onDelete = () => {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success(`${deleting.name} deleted`);
        setDeleting(null);
      },
      onError: (err) => {
        setDeleting(null);
        toast.error(
          err instanceof AppError && err.status === 409
            ? 'Move or delete its items first'
            : err.message || 'Could not delete the category. Try again.',
        );
      },
    });
  };

  const header = <AppHeader variant="admin" safeTop title="Manage categories" />;
  const addError = detailFor(create.error, 'name') ?? (create.error ? create.error.message : undefined);

  return (
    <Screen
      scroll
      edges={['bottom', 'left', 'right']}
      header={header}
      statusBarStyle="light"
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await categories.refetch();
            setRefreshing(false);
          }}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
      testID="admin-categories"
    >
      <Card style={styles.add}>
        <TextField
          label="New category"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (create.error) create.reset();
          }}
          placeholder="e.g. Drinks"
          maxLength={MAX_NAME}
          returnKeyType="done"
          onSubmitEditing={onAdd}
          error={addError}
          testID="category-new-name"
        />
        <Button
          title="Add category"
          leftIcon="add"
          onPress={onAdd}
          loading={create.isPending}
          disabled={!name.trim()}
          testID="category-add"
        />
      </Card>

      {categories.isPending ? (
        <LoadingState variant="list" count={4} label="Loading categories" />
      ) : categories.isError && !categories.data ? (
        <ErrorState error={categories.error} onRetry={() => categories.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          icon="albums-outline"
          title="No categories yet"
          message="Add one above, e.g. Main dishes, Breakfast, Drinks."
        />
      ) : (
        <Card padding={0}>
          <View style={styles.list}>
          <Text style={styles.hint}>Customers see the categories in this order.</Text>
          {list.map((c, index) => (
            <View key={c.id}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.row} testID={`category-${c.id}`}>
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={2}>
                    {c.name}
                  </Text>
                  <Text style={styles.count}>
                    {c.itemCount} {c.itemCount === 1 ? 'item' : 'items'}
                  </Text>
                </View>
                <IconButton
                  icon="arrow-up"
                  accessibilityLabel={`Move ${c.name} up`}
                  onPress={() => onMove(index, -1)}
                  disabled={index === 0 || reorder.isPending}
                  size={20}
                />
                <IconButton
                  icon="arrow-down"
                  accessibilityLabel={`Move ${c.name} down`}
                  onPress={() => onMove(index, 1)}
                  disabled={index === list.length - 1 || reorder.isPending}
                  size={20}
                />
                <IconButton
                  icon="create-outline"
                  accessibilityLabel={`Rename ${c.name}`}
                  onPress={() => openRename(c)}
                  size={20}
                />
                <IconButton
                  icon="trash-outline"
                  color={colors.error}
                  accessibilityLabel={`Delete ${c.name}`}
                  onPress={() => setDeleting(c)}
                  size={20}
                  testID={`category-delete-${c.id}`}
                />
              </View>
            </View>
          ))}
          </View>
        </Card>
      )}

      <ConfirmDialog
        visible={renaming !== null}
        title="Rename category"
        confirmLabel="Save"
        loading={rename.isPending}
        confirmDisabled={!newName.trim() || newName.trim() === renaming?.name}
        onCancel={() => setRenaming(null)}
        onConfirm={onRename}
        testID="rename-dialog"
      >
        <TextField
          label="Name"
          value={newName}
          onChangeText={setNewName}
          maxLength={MAX_NAME}
          error={detailFor(rename.error, 'name') ?? (rename.error ? rename.error.message : undefined)}
          testID="rename-input"
        />
      </ConfirmDialog>

      <ConfirmDialog
        visible={deleting !== null}
        title={`Delete ${deleting?.name ?? 'category'}?`}
        message={
          deleting && deleting.itemCount > 0
            ? `It still has ${deleting.itemCount} ${deleting.itemCount === 1 ? 'item' : 'items'}. Move or delete them first.`
            : 'This cannot be undone.'
        }
        confirmLabel="Delete"
        tone="danger"
        loading={remove.isPending}
        confirmDisabled={Boolean(deleting && deleting.itemCount > 0)}
        onCancel={() => setDeleting(null)}
        onConfirm={onDelete}
        testID="delete-category-dialog"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: layout.sectionGap },
  add: { gap: spacing.sm },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xs },
  hint: { ...typography.caption, color: colors.textSecondary, paddingTop: spacing.md, paddingBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64 },
  name: { ...typography.bodyMedium, color: colors.charcoal },
  count: { ...typography.caption, color: colors.textSecondary },
});
