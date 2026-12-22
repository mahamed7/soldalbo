// A2 Dashboard (UI_UX_GUIDE §8, design/screens/admin/02-A2-dashboard.png).
// Polls every POLL.adminDashboard while focused. Revenue = completed orders with a confirmed payment.
import { useCallback, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AdminOrderCard,
  adminRoutes,
  SalesChart,
  StatCard,
} from '../../../src/components/admin';
import {
  Banner,
  Card,
  EmptyState,
  ErrorState,
  Screen,
  SectionHeader,
  Skeleton,
  SkeletonGroup,
  useToast,
  Toggle,
  type IconName,
} from '../../../src/components/ui';
import {
  useDashboard,
  usePaymentsToVerifyCount,
  useRefetchOnFocus,
  useRestaurantSettings,
  useSetAcceptingOrders,
} from '../../../src/hooks/admin';
import { useAuth } from '../../../src/hooks/useAuth';
import { NotificationBell } from '../../../src/components/NotificationBell';
import { colors, fonts, layout, radius, spacing, typography } from '../../../src/theme';
import { formatMoney } from '../../../src/utils/formatMoney';

export default function Dashboard() {
  const { user, restaurant: summary } = useAuth();
  const toast = useToast();
  const dashboard = useDashboard();
  const settings = useRestaurantSettings();
  const toVerify = usePaymentsToVerifyCount();
  const setAccepting = useSetAcceptingOrders();
  const [refreshing, setRefreshing] = useState(false);
  // Depend on the refetch functions, which never change. The query objects change after every
  // request, so depending on them refetches in a loop until the server answers "too many requests".
  const { refetch: refetchDashboard } = dashboard;
  const { refetch: refetchToVerify } = toVerify;
  const { refetch: refetchSettings } = settings;
  const refetchOnFocus = useCallback(() => {
    void refetchDashboard();
    void refetchToVerify();
    void refetchSettings();
  }, [refetchDashboard, refetchToVerify, refetchSettings]);
  useRefetchOnFocus(refetchOnFocus);

  const restaurant = settings.data;
  const name = restaurant?.name ?? summary?.name ?? 'Your restaurant';
  const district = restaurant?.address.district ?? summary?.address.district;
  const accepting = restaurant?.isAcceptingOrders ?? false;
  const openNow = restaurant?.isOpenNow ?? summary?.isOpenNow ?? false;
  const firstName = user?.name.split(' ')[0] ?? '';

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([dashboard.refetch(), settings.refetch(), toVerify.refetch()]);
    setRefreshing(false);
  };

  const toggleOpen = (next: boolean) =>
    setAccepting.mutate(next, {
      onSuccess: () => toast.success(next ? 'You are accepting orders' : 'Orders paused'),
      onError: (err) => toast.error(err.message || 'Could not change the status. Try again.'),
    });

  const statusLabel = !restaurant
    ? 'Loading status…'
    : !accepting
      ? 'Closed · not accepting orders'
      : openNow
        ? 'Open · accepting orders'
        : 'Accepting orders · outside opening hours';

  const header = (
    <DashboardHeader
      greeting={`Welcome back${firstName ? `, ${firstName}` : ''}`}
      subtitle={district ? `${name} · ${district}` : name}
      statusLabel={statusLabel}
      accepting={accepting}
      openNow={openNow}
      disabled={!restaurant || setAccepting.isPending}
      onToggle={toggleOpen}
    />
  );

  const data = dashboard.data;
  const pending = data?.today.pending ?? 0;

  return (
    <Screen
      scroll
      edges={['left', 'right']}
      header={header}
      statusBarStyle="light"
      keyboardAvoiding={false}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
      testID="admin-dashboard"
    >
      {dashboard.isPending ? (
        <DashboardSkeleton />
      ) : dashboard.isError && !data ? (
        <ErrorState
          error={dashboard.error}
          onRetry={() => dashboard.refetch()}
          retrying={dashboard.isRefetching}
        />
      ) : data ? (
        <>
          {dashboard.isError ? (
            <Banner tone="warning" message="Could not refresh. Showing the last figures." />
          ) : null}

          {pending > 0 ? (
            <Card
              highlight="warning"
              onPress={() => router.push({ pathname: adminRoutes.orders, params: { status: 'pending' } })}
              accessibilityLabel={`${pending} new ${pending === 1 ? 'order' : 'orders'} waiting. Open orders`}
              style={styles.newOrders}
              testID="dashboard-new-orders"
            >
              <View style={[styles.circle, { backgroundColor: colors.warningSoft }]}>
                <Ionicons name="notifications-outline" size={20} color={colors.warning} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.newOrdersTitle}>
                  {pending} new {pending === 1 ? 'order' : 'orders'} waiting
                </Text>
                <Text style={styles.caption}>
                  {pending === 1 ? 'Accept or reject it now' : 'Accept or reject them now'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.charcoal} />
            </Card>
          ) : null}

          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <StatCard
                icon="receipt-outline"
                value={String(data.today.totalOrders)}
                label="Today's orders"
                tone="primary"
                testID="stat-orders"
              />
              <StatCard
                icon="cash-outline"
                value={formatMoney(data.today.revenueCents)}
                label="Today's revenue"
                note="Paid orders"
                tone="success"
                testID="stat-revenue"
              />
            </View>
            <View style={styles.gridRow}>
              <StatCard
                icon="time-outline"
                value={String(pending)}
                label="Pending"
                note={pending > 0 ? 'Needs action' : undefined}
                tone="warning"
                onPress={() => router.push({ pathname: adminRoutes.orders, params: { status: 'pending' } })}
                testID="stat-pending"
              />
              <StatCard
                icon="checkmark-done-outline"
                value={String(data.today.completed)}
                label="Completed"
                note={
                  data.today.cancelledOrRejected > 0
                    ? `${data.today.cancelledOrRejected} cancelled/rejected`
                    : undefined
                }
                quietNote
                tone="success"
                testID="stat-completed"
              />
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader title="Quick actions" />
            <View style={styles.gridRow}>
              <QuickAction
                icon="receipt-outline"
                label="New orders"
                count={pending}
                onPress={() => router.push({ pathname: adminRoutes.orders, params: { status: 'pending' } })}
              />
              <QuickAction icon="add" label="Add item" onPress={() => router.push(adminRoutes.newMenuItem)} />
            </View>
            <View style={styles.gridRow}>
              <QuickAction
                icon="wallet-outline"
                label="Verify payments"
                count={toVerify.data ?? 0}
                onPress={() => router.push({ pathname: adminRoutes.payments, params: { tab: 'verify' } })}
              />
              <QuickAction
                icon="storefront-outline"
                label="Restaurant settings"
                onPress={() => router.push(adminRoutes.restaurant)}
              />
            </View>
          </View>

          <Card style={styles.section}>
            <Text style={styles.cardTitle} accessibilityRole="header">
              Sales overview
            </Text>
            <SalesChart days={data.salesByDay} />
          </Card>

          <View style={styles.section}>
            <SectionHeader
              title="Recent orders"
              actionLabel="View all"
              onAction={() => router.push(adminRoutes.orders)}
            />
            {data.recentOrders.length === 0 ? (
              <EmptyState
                icon="receipt-outline"
                title="No orders yet"
                message="New orders show up here as soon as customers place them."
              />
            ) : (
              data.recentOrders.map((o) => (
                <AdminOrderCard
                  key={o.id}
                  order={o}
                  onPress={() => router.push(adminRoutes.order(o.id))}
                  testID={`recent-order-${o.orderNumber}`}
                />
              ))
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function DashboardHeader({
  greeting,
  subtitle,
  statusLabel,
  accepting,
  openNow,
  disabled,
  onToggle,
}: {
  greeting: string;
  subtitle: string;
  statusLabel: string;
  accepting: boolean;
  openNow: boolean;
  disabled: boolean;
  onToggle: (next: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  const dot = accepting ? (openNow ? colors.success : colors.warning) : colors.error;
  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.greetingRow}>
        <Text style={[styles.greeting, styles.flex]} accessibilityRole="header" numberOfLines={2}>
          {greeting}
        </Text>
        <NotificationBell color={colors.white} onPress={() => router.push('/(admin)/notifications')} />
      </View>
      <Text style={styles.subtitle} numberOfLines={1}>
        {subtitle}
      </Text>
      <Pressable
        style={styles.toggle}
        onPress={() => onToggle(!accepting)}
        disabled={disabled}
        accessibilityRole="switch"
        accessibilityState={{ checked: accepting, disabled }}
        accessibilityLabel={`Accepting orders. ${statusLabel}`}
        testID="dashboard-open-toggle"
      >
        <View style={[styles.dot, { backgroundColor: dot }]} />
        <Text style={styles.toggleText} numberOfLines={2}>
          {statusLabel}
        </Text>
        <Toggle value={accepting} onValueChange={onToggle} disabled={disabled} decorative onDark />
      </Pressable>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  count,
  onPress,
}: {
  icon: IconName;
  label: string;
  count?: number;
  onPress: () => void;
}) {
  return (
    <Card
      onPress={onPress}
      padding={spacing.sm}
      style={styles.quickTile}
      accessibilityLabel={count ? `${label}, ${count}` : label}
    >
      <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={20} color={colors.primary} />
        {count ? (
          <View style={styles.count}>
            <Text style={styles.countText}>{count > 99 ? '99+' : count}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.quickLabel} numberOfLines={2}>
        {label}
      </Text>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <SkeletonGroup style={styles.skeleton} label="Loading dashboard">
      <View style={styles.gridRow}>
        <Skeleton height={150} radius={radius.lg} style={styles.flex} />
        <Skeleton height={150} radius={radius.lg} style={styles.flex} />
      </View>
      <View style={styles.gridRow}>
        <Skeleton height={150} radius={radius.lg} style={styles.flex} />
        <Skeleton height={150} radius={radius.lg} style={styles.flex} />
      </View>
      <Skeleton height={98} radius={radius.lg} />
      <Skeleton height={220} radius={radius.lg} />
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: layout.sectionGap },
  header: {
    backgroundColor: colors.charcoal,
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.lg,
    gap: spacing.xxs,
  },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greeting: { ...typography.h2, color: colors.white },
  subtitle: { ...typography.caption, color: colors.border },
  toggle: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: layout.minTouch,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.textSecondary,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  toggleText: { ...typography.bodyMedium, color: colors.white, flex: 1 },
  grid: { gap: layout.cardGap },
  gridRow: { flexDirection: 'row', gap: layout.cardGap },
  section: { gap: layout.cardGap },
  cardTitle: { ...typography.h3, color: colors.charcoal },
  caption: { ...typography.caption, color: colors.textSecondary },
  newOrders: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  newOrdersTitle: { ...typography.bodyMedium, color: colors.charcoal },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Icon above the label: two words fit beside each other even on a 320 dp wide phone.
  quickTile: { flex: 1, gap: spacing.xs, minWidth: 0 },
  quickIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { ...typography.caption, fontFamily: fonts.medium, color: colors.charcoal },
  count: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { ...typography.label, fontSize: 11, lineHeight: 14, color: colors.white },
  skeleton: { gap: layout.cardGap },
});
