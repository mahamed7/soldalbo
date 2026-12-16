// A11 Customers (UI_UX_GUIDE §8): people who ordered at this restaurant, with search.
// Layout uses NativeWind className (Main Agent, NativeWind 4); colours stay theme tokens.
import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { adminRoutes, CustomerRow } from '../../../src/components/admin';
import {
  AppHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SearchBar,
} from '../../../src/components/ui';
import { useCustomers } from '../../../src/hooks/admin';
import { colors } from '../../../src/theme';

export default function CustomersScreen() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 400);
    return () => clearTimeout(t);
  }, [query]);

  const list = useCustomers(search);
  const rows = useMemo(() => list.data?.pages.flatMap((p) => p.items) ?? [], [list.data]);

  const onRefresh = async () => {
    setRefreshing(true);
    await list.refetch();
    setRefreshing(false);
  };

  return (
    <Screen
      edges={['bottom', 'left', 'right']}
      padded={false}
      header={<AppHeader variant="admin" safeTop title="Customers" />}
      statusBarStyle="light"
      keyboardAvoiding={false}
      testID="admin-customers"
    >
      <View className="px-5 pt-4 pb-2">
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search name or phone"
          maxLength={60}
          testID="customers-search"
        />
      </View>

      {list.isPending ? (
        <View className="px-5 pt-3">
          <LoadingState variant="list" count={5} label="Loading customers" />
        </View>
      ) : list.isError && rows.length === 0 ? (
        <View className="px-5 pt-3">
          <ErrorState error={list.error} onRetry={() => list.refetch()} retrying={list.isRefetching} />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.customer.id}
          contentContainerClassName="grow px-5 pt-2 pb-5"
          ItemSeparatorComponent={() => <View className="h-3" />}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
          }}
          ListFooterComponent={
            list.isFetchingNextPage ? <ActivityIndicator className="my-4" color={colors.primary} /> : undefined
          }
          ListEmptyComponent={
            search ? (
              <EmptyState
                icon="search-outline"
                title="No customers match"
                message="Check the name or phone number."
                actionLabel="Clear search"
                onAction={() => setQuery('')}
              />
            ) : (
              <EmptyState
                icon="people-outline"
                title="No customers yet"
                message="People appear here after their first order at your restaurant."
              />
            )
          }
          renderItem={({ item }) => (
            <CustomerRow
              summary={item}
              onPress={() => router.push(adminRoutes.customer(item.customer.id))}
              testID={`customer-${item.customer.id}`}
            />
          )}
        />
      )}
    </Screen>
  );
}
