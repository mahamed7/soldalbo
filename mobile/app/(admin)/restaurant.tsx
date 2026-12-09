// A10 Restaurant settings (UI_UX_GUIDE §8): availability switch, profile + contact, opening hours,
// fulfilment, payment methods. Each section saves on its own (one endpoint each).
import { useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import {
  FulfillmentSection,
  HoursSection,
  PaymentMethodsSection,
  ProfileSection,
} from '../../src/components/admin';
import {
  AppHeader,
  Card,
  ErrorState,
  LoadingState,
  Screen,
  SwitchRow,
  useToast,
} from '../../src/components/ui';
import { useRestaurantSettings, useSetAcceptingOrders } from '../../src/hooks/admin';
import { colors, layout } from '../../src/theme';

export default function RestaurantSettings() {
  const toast = useToast();
  const settings = useRestaurantSettings();
  const setAccepting = useSetAcceptingOrders();
  const [refreshing, setRefreshing] = useState(false);
  // Sections keep their own form state; remount them after a pull-to-refresh.
  const [version, setVersion] = useState(0);
  const r = settings.data;

  const header = <AppHeader variant="admin" safeTop title="Restaurant settings" />;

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
            await settings.refetch();
            setVersion((v) => v + 1);
            setRefreshing(false);
          }}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
      testID="admin-restaurant"
    >
      {settings.isPending ? (
        <LoadingState variant="detail" label="Loading settings" />
      ) : !r ? (
        <ErrorState error={settings.error} onRetry={() => settings.refetch()} retrying={settings.isRefetching} />
      ) : (
        <>
          <Card>
            <SwitchRow
              title="Accepting orders"
              subtitle={
                r.isAcceptingOrders
                  ? r.isOpenNow
                    ? 'Open now: customers can order'
                    : 'On, but outside your opening hours'
                  : 'Paused: customers cannot order'
              }
              icon="power-outline"
              value={r.isAcceptingOrders}
              disabled={setAccepting.isPending}
              onValueChange={(next) =>
                setAccepting.mutate(next, {
                  onSuccess: () => toast.success(next ? 'You are accepting orders' : 'Orders paused'),
                  onError: (err) => toast.error(err.message || 'Could not change the status. Try again.'),
                })
              }
              testID="restaurant-accepting"
            />
          </Card>
          <ProfileSection key={`profile-${version}`} restaurant={r} />
          <HoursSection key={`hours-${version}`} restaurant={r} />
          <FulfillmentSection key={`fulfilment-${version}`} restaurant={r} />
          <PaymentMethodsSection key={`payments-${version}`} restaurant={r} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: layout.sectionGap },
});
