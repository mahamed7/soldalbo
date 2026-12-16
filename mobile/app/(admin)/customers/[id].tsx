// A12 Customer details (UI_UX_GUIDE §8): contact with call button, stats, and this customer's
// orders at this restaurant only. Layout/spacing use NativeWind className; text uses theme typography.
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, RefreshControl, Text, View } from 'react-native';
import { AppError } from '../../../src/api/client';
import { AdminOrderCard, adminRoutes } from '../../../src/components/admin';
import {
  AppHeader,
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  Screen,
  SectionHeader,
  useToast,
} from '../../../src/components/ui';
import { useCustomer } from '../../../src/hooks/admin';
import { colors, layout, typography } from '../../../src/theme';
import { TIME_ZONE } from '../../../src/utils/formatDate';
import { formatMoney } from '../../../src/utils/formatMoney';
import { formatPhone } from '../../../src/utils/phone';

// "15 Dec": short enough for three columns on a small phone.
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short' }).format(new Date(iso));

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 gap-1" accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[typography.h3, { color: colors.charcoal }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={[typography.caption, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

export default function CustomerDetails() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const customer = useCustomer(id);
  const [refreshing, setRefreshing] = useState(false);
  const header = <AppHeader variant="admin" safeTop title="Customer" />;
  const d = customer.data;

  if (customer.isPending) {
    return (
      <Screen scroll edges={['bottom', 'left', 'right']} header={header} statusBarStyle="light">
        <LoadingState variant="detail" label="Loading customer" />
      </Screen>
    );
  }

  if (!d) {
    const notFound = customer.error instanceof AppError && customer.error.status === 404;
    return (
      <Screen edges={['bottom', 'left', 'right']} header={header} statusBarStyle="light">
        <ErrorState
          title={notFound ? 'Customer not found' : undefined}
          message={notFound ? 'Only people who ordered at your restaurant are shown.' : undefined}
          error={customer.error}
          onRetry={notFound ? undefined : () => customer.refetch()}
        />
      </Screen>
    );
  }

  const { stats } = d;

  return (
    <Screen
      scroll
      edges={['bottom', 'left', 'right']}
      header={header}
      statusBarStyle="light"
      contentContainerStyle={{ gap: layout.sectionGap }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await customer.refetch();
            setRefreshing(false);
          }}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
      testID="admin-customer-details"
    >
      <Card>
        <View className="flex-row items-center gap-3">
          <Avatar name={d.customer.name} size={52} />
          <View className="flex-1 gap-0.5">
            <Text style={[typography.h3, { color: colors.charcoal }]} numberOfLines={2}>
              {d.customer.name}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]} selectable>
              {formatPhone(d.customer.phone)}
            </Text>
            {d.customer.email ? (
              <Text style={[typography.caption, { color: colors.textSecondary }]} selectable numberOfLines={1}>
                {d.customer.email}
              </Text>
            ) : null}
          </View>
          <IconButton
            icon="call-outline"
            color={colors.success}
            background={colors.successSoft}
            accessibilityLabel={`Call ${d.customer.name}`}
            onPress={() =>
              void Linking.openURL(`tel:${d.customer.phone}`).catch(() =>
                toast.error('Could not open the dialer. Use the customer number shown here.'),
              )
            }
          />
        </View>
      </Card>

      <Card>
        <View className="flex-row gap-3">
          <Stat label="Orders here" value={String(stats.orderCount)} />
          <Stat label="Completed spend" value={formatMoney(stats.totalSpentCents)} />
          <Stat label="Last order" value={stats.lastOrderAt ? shortDate(stats.lastOrderAt) : '—'} />
        </View>
      </Card>

      <View className="gap-3">
        <SectionHeader title="Order history" />
        {d.orders.length > 0 && d.orders.length < stats.orderCount ? (
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Showing the latest {d.orders.length} of {stats.orderCount} orders
          </Text>
        ) : null}
        {d.orders.length === 0 ? (
          <EmptyState icon="receipt-outline" title="No orders" message="This customer has no orders here." />
        ) : (
          d.orders.map((o) => (
            <AdminOrderCard
              key={o.id}
              order={o}
              onPress={() => router.push(adminRoutes.order(o.id))}
              testID={`customer-order-${o.orderNumber}`}
            />
          ))
        )}
      </View>
    </Screen>
  );
}
