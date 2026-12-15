// A10 Restaurant settings (UI_UX_GUIDE §8): availability switch, profile + contact, opening hours,
// fulfilment, payment methods. Each section saves on its own (one endpoint each).
import { useRef, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";
import {
  FulfillmentSection,
  HoursSection,
  PaymentMethodsSection,
  ProfileSection,
} from "../../src/components/admin";
import {
  AppHeader,
  Card,
  Chip,
  ErrorState,
  LoadingState,
  Screen,
  SwitchRow,
  useToast,
} from "../../src/components/ui";
import {
  useRestaurantSettings,
  useSetAcceptingOrders,
} from "../../src/hooks/admin";
import { colors, layout, spacing } from "../../src/theme";

const SECTIONS = [
  { key: "profile", label: "Profile" },
  { key: "hours", label: "Hours" },
  { key: "fulfilment", label: "Fulfilment" },
  { key: "payments", label: "Payments" },
] as const;
type SectionKey = (typeof SECTIONS)[number]["key"];

export default function RestaurantSettings() {
  const toast = useToast();
  const settings = useRestaurantSettings();
  const setAccepting = useSetAcceptingOrders();
  const [refreshing, setRefreshing] = useState(false);
  // Sections keep their own form state; remount them after a pull-to-refresh.
  const [version, setVersion] = useState(0);
  const r = settings.data;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Partial<Record<SectionKey, number>>>({});
  const [active, setActive] = useState<SectionKey>("profile");

  const jump = (key: SectionKey) => {
    setActive(key);
    scrollRef.current?.scrollTo({
      y: Math.max(0, (offsets.current[key] ?? 0) - spacing.sm),
      animated: true,
    });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y + spacing.xxl;
    let current: SectionKey = "profile";
    for (const { key } of SECTIONS)
      if ((offsets.current[key] ?? Infinity) <= y) current = key;
    setActive((prev) => (prev === current ? prev : current));
  };
  const header = (
    <>
      <AppHeader variant="admin" safeTop title="Restaurant settings" />
      {r ? (
        <View style={styles.nav}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            {SECTIONS.map((sec) => (
              <Chip
                key={sec.key}
                label={sec.label}
                selected={active === sec.key}
                onPress={() => jump(sec.key)}
                accessibilityLabel={`Go to ${sec.label}`}
                testID={`restaurant-nav-${sec.key}`}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </>
  );

  return (
    <Screen
      padded={false}
      edges={["bottom", "left", "right"]}
      header={header}
      statusBarStyle="light"
      testID="admin-restaurant"
    >
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={64}
        onScroll={onScroll}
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
      >
        {settings.isPending ? (
          <LoadingState variant="detail" label="Loading settings" />
        ) : !r ? (
          <ErrorState
            error={settings.error}
            onRetry={() => settings.refetch()}
            retrying={settings.isRefetching}
          />
        ) : (
          <>
            <Card>
              <SwitchRow
                title="Accepting orders"
                subtitle={
                  r.isAcceptingOrders
                    ? r.isOpenNow
                      ? "Open now: customers can order"
                      : "On, but outside your opening hours"
                    : "Paused: customers cannot order"
                }
                icon="power-outline"
                value={r.isAcceptingOrders}
                disabled={setAccepting.isPending}
                onValueChange={(next) =>
                  setAccepting.mutate(next, {
                    onSuccess: () =>
                      toast.success(
                        next ? "You are accepting orders" : "Orders paused",
                      ),
                    onError: (err) =>
                      toast.error(
                        err.message ||
                          "Could not change the status. Try again.",
                      ),
                  })
                }
                testID="restaurant-accepting"
              />
            </Card>
            <View
              onLayout={(e) => {
                offsets.current.profile = e.nativeEvent.layout.y;
              }}
            >
              <ProfileSection key={`profile-${version}`} restaurant={r} />
            </View>
            <View
              onLayout={(e) => {
                offsets.current.hours = e.nativeEvent.layout.y;
              }}
            >
              <HoursSection key={`hours-${version}`} restaurant={r} />
            </View>
            <View
              onLayout={(e) => {
                offsets.current.fulfilment = e.nativeEvent.layout.y;
              }}
            >
              <FulfillmentSection
                key={`fulfilment-${version}`}
                restaurant={r}
              />
            </View>
            <View
              onLayout={(e) => {
                offsets.current.payments = e.nativeEvent.layout.y;
              }}
            >
              <PaymentMethodsSection
                key={`payments-${version}`}
                restaurant={r}
              />
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    gap: layout.sectionGap,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  nav: {
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingVertical: spacing.xs,
  },
  chips: { gap: spacing.xs, paddingHorizontal: layout.screenPadding },
});
