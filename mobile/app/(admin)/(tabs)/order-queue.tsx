// A3 Orders (UI_UX_GUIDE §8, design/screens/admin/03-A3-orders.png): status chips with counts,
// search by order number or phone, pull to refresh, polling every POLL.adminOrders while focused.
// Pending cards accept (ready-time sheet) or reject (reason) in place.
import { useEffect, useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { AdminOrderCounts } from '../../../src/api/adminOrders';
import {
  actionErrorMessage,
  AdminOrderCard,
  adminRoutes,
  detailFor,
  PollingNote,
  ReadyTimeSheet,
  ReasonDialog,
} from '../../../src/components/admin';
import {
  AppHeader,
  Banner,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SearchBar,
  useToast,
} from '../../../src/components/ui';
import {
  useAdminOrders,
  useQuickOrderActions,
  useRefetchOnFocus,
  useRestaurantSettings,
} from '../../../src/hooks/admin';
import { useAuth } from '../../../src/hooks/useAuth';
import { POLL } from '../../../src/constants/orderStatus';
import type { Order } from '../../../src/types/api';
import { colors, layout, spacing, typography } from '../../../src/theme';

type FilterKey = 'active' | 'pending' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled';

const FILTERS: { key: FilterKey; label: string; status: string; empty: string }[] = [
  { key: 'active', label: 'Active', status: 'active', empty: 'No active orders right now' },
  { key: 'pending', label: 'Pending', status: 'pending', empty: 'No pending orders right now' },
  { key: 'accepted', label: 'Accepted', status: 'accepted', empty: 'No accepted orders' },
  { key: 'preparing', label: 'Preparing', status: 'preparing', empty: 'Nothing is being prepared' },
  {
    key: 'ready',
    label: 'Ready',
    status: 'ready_for_pickup,out_for_delivery',
    empty: 'No orders ready or out for delivery',
  },
  { key: 'completed', label: 'Completed', status: 'completed', empty: 'No completed orders yet' },
  { key: 'cancelled', label: 'Cancelled', status: 'cancelled,rejected', empty: 'No cancelled or rejected orders' },
];

function countFor(key: FilterKey, c?: AdminOrderCounts) {
  if (!c) return undefined;
  if (key === 'active') return c.pending + c.accepted + c.preparing + c.ready;
  return c[key];
}

const isFilter = (v: unknown): v is FilterKey => FILTERS.some((f) => f.key === v);

export default function OrdersScreen() {
  const params = useLocalSearchParams<{ status?: string }>();
  const toast = useToast();
  const { restaurant: summary } = useAuth();
  const settings = useRestaurantSettings();
  const [filter, setFilter] = useState<FilterKey>(isFilter(params.status) ? params.status : 'active');
  const [prevStatus, setPrevStatus] = useState(params.status);
  if (params.status !== prevStatus) {
    setPrevStatus(params.status);
    if (isFilter(params.status)) setFilter(params.status);
  }
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [accepting, setAccepting] = useState<Order | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const { accept, reject } = useQuickOrderActions();

  // Search after a short pause in typing.
  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 400);
    return () => clearTimeout(t);
  }, [query]);

  const active = FILTERS.find((f) => f.key === filter)!;
  const list = useAdminOrders({ status: active.status, search: search || undefined });
  useRefetchOnFocus(list.refetch);

  const orders = useMemo(() => list.data?.pages.flatMap((p) => p.orders) ?? [], [list.data]);
  const counts = list.data?.pages[0]?.counts;

  const onRefresh = async () => {
    setRefreshing(true);
    await list.refetch();
    setRefreshing(false);
  };

  const onActionError = (err: unknown) => {
    toast.error(actionErrorMessage(err));
    void list.refetch();
  };

  const restaurantName = settings.data?.name ?? summary?.name;
  const header = (
    <AppHeader
      variant="admin"
      safeTop
      showBack={false}
      title="Orders"
      subtitle={restaurantName}
      right={{ icon: 'refresh', onPress: onRefresh, accessibilityLabel: 'Refresh orders' }}
    />
  );

  return (
    <Screen
      edges={['left', 'right']}
      padded={false}
      header={header}
      statusBarStyle="light"
      keyboardAvoiding={false}
      testID="admin-orders"
    >
      <View style={styles.top}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search order number or phone"
          maxLength={40}
          testID="orders-search"
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          accessibilityRole="tablist"
        >
          {FILTERS.map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              count={countFor(f.key, counts)}
              selected={f.key === filter}
              onPress={() => setFilter(f.key)}
              testID={`orders-filter-${f.key}`}
            />
          ))}
        </ScrollView>
        <PollingNote updatedAt={list.dataUpdatedAt} intervalMs={POLL.adminOrders} />
        {list.isError && orders.length > 0 ? (
          <Banner
            tone="warning"
            message="Can't reach the server. These orders may be out of date."
            testID="orders-stale"
          />
        ) : null}
        {(counts?.pending ?? 0) > 0 && filter !== 'active' && filter !== 'pending' ? (
          <Card
            highlight="warning"
            padding={spacing.sm}
            onPress={() => setFilter('pending')}
            accessibilityLabel={`${counts!.pending} pending ${counts!.pending === 1 ? 'order' : 'orders'} waiting. Tap to view`}
            testID="orders-pending-banner"
          >
            <View style={styles.pendingBanner}>
              <Text style={styles.pendingBannerText}>
                {counts!.pending} new pending {counts!.pending === 1 ? 'order' : 'orders'} waiting
              </Text>
              <Text style={styles.pendingBannerAction}>View</Text>
            </View>
          </Card>
        ) : null}
      </View>

      {list.isPending ? (
        <LoadingState variant="list" count={4} style={styles.pad} label="Loading orders" />
      ) : list.isError && orders.length === 0 ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} retrying={list.isRefetching} style={styles.pad} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={Separator}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
          }}
          ListFooterComponent={
            list.isFetchingNextPage ? <ActivityIndicator color={colors.primary} style={styles.more} /> : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon="receipt-outline"
              title={search ? 'No orders match your search' : active.empty}
              message={search ? 'Check the order number or phone and try again.' : 'New orders appear here automatically.'}
              actionLabel={search ? 'Clear search' : undefined}
              onAction={search ? () => setQuery('') : undefined}
            />
          }
          renderItem={({ item }) => (
            <AdminOrderCard
              order={item}
              onPress={() => router.push(adminRoutes.order(item.id))}
              onAccept={() => setAccepting(item)}
              onReject={() => setRejecting(item)}
              testID={`order-card-${item.orderNumber}`}
            />
          )}
        />
      )}

      <ReadyTimeSheet
        visible={accepting !== null}
        orderNumber={accepting?.orderNumber ?? ''}
        defaultMinutes={settings.data?.avgPrepMinutes ?? summary?.avgPrepMinutes}
        loading={accept.isPending}
        onClose={() => setAccepting(null)}
        onAccept={(minutes) =>
          accepting &&
          accept.mutate(
            { id: accepting.id, minutes },
            {
              onSuccess: (o) => {
                setAccepting(null);
                toast.success(`${o.orderNumber} accepted`);
              },
              onError: (err) => {
                setAccepting(null);
                onActionError(err);
              },
            },
          )
        }
      />
      <ReasonDialog
        visible={rejecting !== null}
        title={`Reject ${rejecting?.orderNumber ?? 'order'}?`}
        message="The customer sees this reason."
        placeholder="e.g. We are out of rice today"
        confirmLabel="Reject order"
        loading={reject.isPending}
        error={detailFor(reject.error, 'reason')}
        onCancel={() => {
          reject.reset();
          setRejecting(null);
        }}
        onConfirm={(reason) =>
          rejecting &&
          reject.mutate(
            { id: rejecting.id, reason },
            {
              onSuccess: (o) => {
                setRejecting(null);
                toast.success(`${o.orderNumber} rejected`);
              },
              onError: (err) => {
                if (detailFor(err, 'reason')) return;
                setRejecting(null);
                onActionError(err);
              },
            },
          )
        }
      />
    </Screen>
  );
}

function Separator() {
  return <View style={styles.separator} />;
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
  list: { padding: layout.screenPadding, paddingTop: spacing.xs, flexGrow: 1 },
  separator: { height: layout.cardGap },
  more: { marginVertical: spacing.md },
  pendingBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  pendingBannerText: { ...typography.bodyMedium, color: colors.charcoal, flex: 1 },
  pendingBannerAction: { ...typography.button, color: colors.primaryText },
});
