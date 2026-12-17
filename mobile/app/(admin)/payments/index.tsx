// A8 Payments (UI_UX_GUIDE §8): "To verify" (submitted) · All, with method and status filters.
// Payments are verified by hand; "Paid" only ever means status confirmed.
import { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { adminRoutes, PaymentRow } from '../../../src/components/admin';
import {
  AppHeader,
  Chip,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SegmentedControl,
} from '../../../src/components/ui';
import { useAdminPayments, useRefetchOnFocus } from '../../../src/hooks/admin';
import {
  PAYMENT_METHOD_LABEL,
  type PaymentMethod,
  type PaymentStatus,
} from '../../../src/constants/payment';
import { colors, layout, spacing } from '../../../src/theme';

type Tab = 'verify' | 'all';

const STATUS_FILTERS: { value?: PaymentStatus; label: string }[] = [
  { label: 'All' },
  { value: 'pending', label: 'Not paid yet' },
  { value: 'processing', label: 'Waiting for approval' },
  { value: 'submitted', label: 'Awaiting verification' },
  { value: 'confirmed', label: 'Paid' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'refunded', label: 'Refunded' },
];

const METHODS: PaymentMethod[] = ['zaad', 'edahab', 'cash'];

export default function PaymentsScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'all' ? 'all' : 'verify');
  const [prevTab, setPrevTab] = useState(params.tab);
  if (params.tab !== prevTab) {
    setPrevTab(params.tab);
    if (params.tab === 'verify' || params.tab === 'all') setTab(params.tab);
  }
  const [status, setStatus] = useState<PaymentStatus | undefined>();
  const [method, setMethod] = useState<PaymentMethod | undefined>();
  const [refreshing, setRefreshing] = useState(false);

  const filters = { status: tab === 'verify' ? ('submitted' as const) : status, method };
  const list = useAdminPayments(filters);
  useRefetchOnFocus(list.refetch);
  const payments = useMemo(() => list.data?.pages.flatMap((p) => p.data) ?? [], [list.data]);
  const total = list.data?.pages[0]?.meta?.total;

  const onRefresh = async () => {
    setRefreshing(true);
    await list.refetch();
    setRefreshing(false);
  };

  const filtered = Boolean(method || (tab === 'all' && status));

  return (
    <Screen
      edges={['bottom', 'left', 'right']}
      padded={false}
      header={<AppHeader variant="admin" safeTop title="Payments" />}
      statusBarStyle="light"
      keyboardAvoiding={false}
      testID="admin-payments"
    >
      <View style={styles.top}>
        <SegmentedControl<Tab>
          options={[
            { value: 'verify', label: tab === 'verify' && total !== undefined ? `To verify · ${total}` : 'To verify' },
            { value: 'all', label: 'All' },
          ]}
          value={tab}
          onChange={setTab}
          accessibilityLabel="Which payments"
          testID="payments-tab"
        />
        <View style={styles.wrapChips}>
          <Chip
            label="Any"
            accessibilityLabel="Any method"
            selected={!method}
            onPress={() => setMethod(undefined)}
          />
          {METHODS.map((m) => (
            <Chip key={m} label={PAYMENT_METHOD_LABEL[m]} selected={method === m} onPress={() => setMethod(m)} />
          ))}
        </View>
        {tab === 'all' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.bleed}
            contentContainerStyle={styles.bleedChips}
          >
            {STATUS_FILTERS.map((s) => (
              <Chip
                key={s.label}
                label={s.label}
                selected={status === s.value}
                onPress={() => setStatus(s.value)}
              />
            ))}
          </ScrollView>
        ) : null}
      </View>

      {list.isPending ? (
        <LoadingState variant="list" count={4} style={styles.pad} label="Loading payments" />
      ) : list.isError && payments.length === 0 ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} retrying={list.isRefetching} style={styles.pad} />
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(p) => p.id}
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
            tab === 'verify' && !method ? (
              <EmptyState
                icon="checkmark-done-outline"
                title="Nothing to verify"
                message="When a customer sends a ZAAD or eDahab reference, it shows up here."
                actionLabel="See all payments"
                onAction={() => setTab('all')}
              />
            ) : (
              <EmptyState
                icon="wallet-outline"
                title={filtered ? 'No payments match' : 'No payments yet'}
                message={filtered ? 'Try another filter.' : 'Payments appear when customers place orders.'}
                actionLabel={filtered ? 'Clear filters' : undefined}
                onAction={
                  filtered
                    ? () => {
                        setMethod(undefined);
                        setStatus(undefined);
                      }
                    : undefined
                }
              />
            )
          }
          renderItem={({ item }) => (
            <PaymentRow
              payment={item}
              onPress={() => router.push(adminRoutes.payment(item.id))}
              testID={`payment-${item.id}`}
            />
          )}
        />
      )}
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
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  // Full-bleed scroller: chips scroll to the screen edge instead of stopping at the padding.
  bleed: { marginHorizontal: -layout.screenPadding },
  bleedChips: { gap: spacing.xs, paddingHorizontal: layout.screenPadding },
  pad: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.sm },
  list: { padding: layout.screenPadding, paddingTop: spacing.xs, flexGrow: 1 },
  separator: { height: layout.cardGap },
  more: { marginVertical: spacing.md },
});
