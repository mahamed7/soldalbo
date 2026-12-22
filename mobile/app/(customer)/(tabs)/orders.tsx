// C13 Orders tab (UI_UX_GUIDE §7): Active / Past segments, OrderCards, pull to refresh, empty
// states. Active orders poll every POLL.customerOrders ms while this tab is focused.
import { useCallback, useState } from 'react';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SegmentedControl,
} from '../../../src/components/ui';
import { OfflineBanner, OrderCard } from '../../../src/components/customer';
import { POLL } from '../../../src/constants/orderStatus';
import { useMyOrders } from '../../../src/hooks/customer/useOrders';
import { colors, layout, spacing, typography } from '../../../src/theme';

type Scope = 'active' | 'past';

const EMPTY: Record<Scope, { title: string; message: string }> = {
  active: { title: 'No active orders', message: 'Hungry? Find something good nearby.' },
  past: { title: 'No past orders yet', message: 'Orders you complete or cancel will show up here.' },
};

export default function Orders() {
  const [scope, setScope] = useState<Scope>('active');
  const focused = useIsFocused();
  const orders = useMyOrders(scope, { poll: scope === 'active' && focused ? POLL.customerOrders : false });
  const [refreshing, setRefreshing] = useState(false);
  const { refetch, isStale } = orders;

  // Coming back to the tab shows fresh data, without asking again for data that is seconds old.
  // Placing an order clears this list, so a new order is always there.
  useFocusEffect(
    useCallback(() => {
      if (isStale) void refetch();
    }, [refetch, isStale]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch().catch(() => {});
    setRefreshing(false);
  };

  const list = orders.data?.pages.flatMap((p) => p.data) ?? [];

  let empty;
  if (orders.isPending) {
    empty = <LoadingState variant="list" count={4} label="Loading orders" />;
  } else if (orders.isError && !orders.data) {
    empty = <ErrorState error={orders.error} onRetry={() => void refetch()} retrying={orders.isRefetching} />;
  } else {
    empty = (
      <EmptyState
        icon="receipt-outline"
        title={EMPTY[scope].title}
        message={EMPTY[scope].message}
        actionLabel="Browse restaurants"
        onAction={() => router.push('/(customer)/(tabs)/explore')}
        testID={`orders-empty-${scope}`}
      />
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']} padded={false} keyboardAvoiding={false}>
      <View style={styles.top}>
        <Text style={styles.title} accessibilityRole="header">
          Orders
        </Text>
        <SegmentedControl<Scope>
          accessibilityLabel="Order list"
          value={scope}
          onChange={setScope}
          testID="orders-scope"
          options={[
            { value: 'active', label: 'Active' },
            { value: 'past', label: 'Past' },
          ]}
        />
        <OfflineBanner error={orders.error} />
      </View>
      <FlatList
        data={list}
        keyExtractor={(o) => o.id}
        renderItem={({ item }) => (
          <OrderCard order={item} onPress={() => router.push(`/(customer)/order/${item.id}`)} testID={`order-${item.orderNumber}`} />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={empty}
        ListFooterComponent={
          orders.isFetchingNextPage ? <LoadingState variant="list" count={1} label="Loading more" /> : undefined
        }
        onEndReached={() => {
          if (orders.hasNextPage && !orders.isFetchingNextPage) void orders.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.list}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm },
  title: { ...typography.h1, color: colors.charcoal },
  list: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.xs, paddingBottom: spacing.xl, flexGrow: 1 },
  separator: { height: layout.cardGap },
});
