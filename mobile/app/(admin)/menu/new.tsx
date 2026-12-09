// A6 Add item (UI_UX_GUIDE §8).
import { router, useLocalSearchParams } from 'expo-router';
import { adminRoutes, MenuItemForm } from '../../../src/components/admin';
import {
  AppHeader,
  EmptyState,
  ErrorState,
  goBackOrHome,
  LoadingState,
  Screen,
  useToast,
} from '../../../src/components/ui';
import { useCategories, useSaveMenuItem } from '../../../src/hooks/admin';

export default function NewMenuItem() {
  const { categoryId } = useLocalSearchParams<{ categoryId?: string }>();
  const toast = useToast();
  const categories = useCategories();
  const save = useSaveMenuItem();

  const header = <AppHeader variant="admin" safeTop title="Add item" />;

  return (
    <Screen scroll edges={['bottom', 'left', 'right']} header={header} statusBarStyle="light" testID="admin-new-item">
      {categories.isPending ? (
        <LoadingState variant="detail" label="Loading categories" />
      ) : categories.isError ? (
        <ErrorState error={categories.error} onRetry={() => categories.refetch()} />
      ) : categories.data.length === 0 ? (
        <EmptyState
          icon="albums-outline"
          title="Create a category first"
          message="Every item belongs to a category, e.g. Main dishes or Drinks."
          actionLabel="Manage categories"
          onAction={() => router.replace(adminRoutes.categories)}
        />
      ) : (
        <MenuItemForm
          categories={categories.data}
          initialCategoryId={categoryId}
          onSubmit={async (body) => {
            const item = await save.mutateAsync(body);
            toast.success(`${item.name} added to the menu`);
            goBackOrHome();
          }}
        />
      )}
    </Screen>
  );
}
