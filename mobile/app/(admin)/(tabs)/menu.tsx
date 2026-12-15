// A5 Menu (UI_UX_GUIDE §8): items grouped by category, search, category and availability
// filters, inline availability switch (optimistic, rolls back on error), "+ Add item".
import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { adminRoutes, groupMenu, MenuItemRow, type Availability } from '../../../src/components/admin';
import {
  AppHeader,
  Button,
  Card,
  Chip,
  Divider,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SearchBar,
  SegmentedControl,
  useToast,
} from '../../../src/components/ui';
import {
  useCategories,
  useMenuItems,
  useRefetchOnFocus,
  useToggleAvailability,
} from '../../../src/hooks/admin';
import type { MenuItem } from '../../../src/types/api';
import { colors, layout, shadows, spacing, typography } from '../../../src/theme';

export default function MenuScreen() {
  const toast = useToast();
  const items = useMenuItems();
  const categories = useCategories();
  const toggle = useToggleAvailability();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [availability, setAvailability] = useState<Availability>('all');
  const [refreshing, setRefreshing] = useState(false);
  useRefetchOnFocus(items.refetch);

  const cats = categories.data ?? [];
  const sections = useMemo(
    () => groupMenu(items.data ?? [], cats, { categoryId, search, availability }),
    [items.data, cats, categoryId, search, availability],
  );
  // One list entry per category so each group renders as a single rounded card.
  const groups = useMemo(
    () => sections.map((s) => ({ key: s.title, title: s.title, count: s.data.length, data: [s.data] })),
    [sections],
  );
  const filtered = Boolean(search || categoryId || availability !== 'all');

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([items.refetch(), categories.refetch()]);
    setRefreshing(false);
  };

  const onToggle = (item: MenuItem, isAvailable: boolean) =>
    toggle.mutate(
      { id: item.id, isAvailable },
      {
        onSuccess: () =>
          toast.show(`${item.name} is now ${isAvailable ? 'available' : 'unavailable'}`, { bottomOffset: 72 }),
        onError: (err) =>
          toast.error(err.message || `Could not update ${item.name}. Try again.`, { bottomOffset: 72 }),
      },
    );

  const clearFilters = () => {
    setSearch('');
    setCategoryId(undefined);
    setAvailability('all');
  };

  const header = (
    <AppHeader
      variant="admin"
      safeTop
      showBack={false}
      title="Menu"
      right={{
        icon: 'albums-outline',
        onPress: () => router.push(adminRoutes.categories),
        accessibilityLabel: 'Manage categories',
      }}
    />
  );

  const loading = items.isPending || categories.isPending;
  const error = items.error ?? categories.error;

  let body;
  if (loading) {
    body = <LoadingState variant="list" count={5} style={styles.pad} label="Loading menu" />;
  } else if (error && !items.data) {
    body = (
      <ErrorState
        error={error}
        onRetry={() => {
          void items.refetch();
          void categories.refetch();
        }}
        style={styles.pad}
      />
    );
  } else if (cats.length === 0) {
    body = (
      <EmptyState
        icon="albums-outline"
        title="Create your first category"
        message="Items are grouped by category, e.g. Main dishes, Drinks."
        actionLabel="Manage categories"
        onAction={() => router.push(adminRoutes.categories)}
      />
    );
  } else {
    body = (
      <SectionList
        sections={groups}
        keyExtractor={(g) => g[0]?.id ?? 'group'}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {section.title} · {section.count}
          </Text>
        )}
        renderItem={({ item: group }) => (
          <Card padding={0}>
            {group.map((item, i) => (
              <View key={item.id}>
                {i > 0 ? <Divider inset={spacing.md} /> : null}
                <MenuItemRow
                  item={item}
                  onPress={() => router.push(adminRoutes.menuItem(item.id))}
                  onToggleAvailability={(next) => onToggle(item, next)}
                  testID={`menu-item-${item.id}`}
                />
              </View>
            ))}
          </Card>
        )}
        ListEmptyComponent={
          filtered ? (
            <EmptyState
              icon="search-outline"
              title="No items match"
              message="Try another search or filter."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          ) : (
            <EmptyState
              icon="fast-food-outline"
              title="No menu items yet"
              message="Add your dishes and drinks so customers can order them."
              actionLabel="Add item"
              onAction={() => router.push(adminRoutes.newMenuItem)}
            />
          )
        }
      />
    );
  }

  return (
    <Screen
      edges={['left', 'right']}
      padded={false}
      header={header}
      statusBarStyle="light"
      keyboardAvoiding={false}
      testID="admin-menu"
    >
      {cats.length > 0 ? (
        <View style={styles.top}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search menu items" testID="menu-search" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Chip label="All" selected={!categoryId} onPress={() => setCategoryId(undefined)} />
            {cats.map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                count={c.itemCount}
                selected={categoryId === c.id}
                onPress={() => setCategoryId(c.id)}
              />
            ))}
          </ScrollView>
          <SegmentedControl<Availability>
            options={[
              { value: 'all', label: 'All' },
              { value: 'available', label: 'Available' },
              { value: 'unavailable', label: 'Unavailable' },
            ]}
            value={availability}
            onChange={setAvailability}
            accessibilityLabel="Availability"
            testID="menu-availability"
          />
        </View>
      ) : null}

      {body}

      {cats.length > 0 ? (
        <View style={styles.fab} pointerEvents="box-none">
          <Button
            title="Add item"
            leftIcon="add"
            size="md"
            onPress={() => router.push(adminRoutes.newMenuItem)}
            style={shadows.card}
            testID="menu-add"
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  chips: { gap: spacing.xs, paddingVertical: spacing.xxs },
  pad: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.sm },
  list: { paddingHorizontal: layout.screenPadding, paddingBottom: 96, flexGrow: 1 },
  sectionTitle: {
    ...typography.h3,
    color: colors.charcoal,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
    backgroundColor: colors.background,
  },
  fab: { position: 'absolute', right: layout.screenPadding, bottom: spacing.lg },
});
