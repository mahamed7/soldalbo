// C7 Restaurant details (UI_UX_GUIDE §7): 16:9 cover with back button, logo, name, cuisines,
// rating, open status + today's hours, info tiles (prep time, delivery fee, min order,
// pickup/delivery), expandable description, closed banner, sticky category tabs that scroll to
// their section, FoodRows (unavailable greyed, not addable; closed → add disabled), ViewCartBar.
import { useRef, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { assetUrl } from '../../../src/api/client';
import {
  Avatar,
  Banner,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  Screen,
  TextLink,
  goBackOrHome,
  type IconName,
} from '../../../src/components/ui';
import {
  CategoryPill,
  FoodRow,
  OfflineBanner,
  RemoteImage,
  VIEW_CART_BAR_HEIGHT,
  ViewCartBar,
  cuisineLine,
  fulfillmentText,
  hoursText,
  isNotFound,
  prepRange,
  ratingText,
} from '../../../src/components/customer';
import { useAddToCart } from '../../../src/hooks/customer/useAddToCart';
import { useRestaurant, useRestaurantMenu } from '../../../src/hooks/customer/useCatalog';
import { useCart } from '../../../src/store/CartContext';
import { colors, fonts, layout, radius, spacing, typography } from '../../../src/theme';
import type { MenuItem, Restaurant } from '../../../src/types/api';
import { formatMoney } from '../../../src/utils/formatMoney';

const TABS_HEIGHT = 50;

function InfoTile({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${value} ${label}`}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={styles.tileValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.tileLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function BackButton({ top }: { top: number }) {
  return (
    <View style={[styles.back, { top }]}>
      <IconButton
        icon="chevron-back"
        onPress={goBackOrHome}
        accessibilityLabel="Go back"
        background={colors.surface}
        testID="restaurant-back"
      />
    </View>
  );
}

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const restaurantQuery = useRestaurant(id);
  const menuQuery = useRestaurantMenu(id);
  const cart = useCart();
  const { add, dialog } = useAddToCart({ toastOffset: cart.isEmpty ? undefined : VIEW_CART_BAR_HEIGHT + spacing.lg });

  const scrollRef = useRef<ScrollViewInstance>(null);
  const tabsRef = useRef<ScrollViewInstance>(null);
  const sectionsTop = useRef(0);
  const sectionY = useRef<Record<string, number>>({});
  const pillX = useRef<Record<string, number>>({});
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const restaurant = restaurantQuery.data;
  const categories = (menuQuery.data?.categories ?? []).filter((c) => c.items.length > 0);
  const current = activeCategory ?? categories[0]?.id ?? null;

  const selectCategory = (catId: string, scroll = true) => {
    setActiveCategory(catId);
    const x = pillX.current[catId];
    if (x !== undefined) tabsRef.current?.scrollTo({ x: Math.max(0, x - layout.screenPadding), animated: true });
    if (scroll) {
      const y = sectionsTop.current + (sectionY.current[catId] ?? 0) - TABS_HEIGHT;
      scrollRef.current?.scrollTo({ y: Math.max(0, y), animated: true });
    }
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y + TABS_HEIGHT + spacing.md;
    let found = categories[0]?.id ?? null;
    for (const c of categories) {
      const top = sectionY.current[c.id];
      if (top !== undefined && sectionsTop.current + top <= y) found = c.id;
    }
    if (found && found !== current) selectCategory(found, false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([restaurantQuery.refetch(), menuQuery.refetch()]);
    setRefreshing(false);
  };

  const quickAdd = (r: Restaurant, item: MenuItem) =>
    add({
      restaurant: { id: r.id, name: r.name, logoUrl: r.logoUrl },
      item: { id: item.id, name: item.name, imageUrl: item.imageUrl, priceCents: item.priceCents },
      quantity: 1,
    });

  if (restaurantQuery.isPending) {
    return (
      <Screen edges={['left', 'right', 'bottom']} padded={false}>
        <LoadingState variant="detail" label="Loading restaurant" style={styles.loading} />
        <BackButton top={insets.top + spacing.xs} />
      </Screen>
    );
  }

  if (!restaurant) {
    const notFound = isNotFound(restaurantQuery.error);
    return (
      <Screen edges={['left', 'right', 'bottom']} contentContainerStyle={styles.center}>
        {notFound ? (
          <EmptyState
            icon="storefront-outline"
            title="This restaurant isn't available"
            message="It may have closed its page. Find another place nearby."
            actionLabel="Back to home"
            onAction={() => router.replace('/(customer)/(tabs)/home')}
          />
        ) : (
          <ErrorState
            error={restaurantQuery.error}
            onRetry={() => void restaurantQuery.refetch()}
            retrying={restaurantQuery.isRefetching}
          />
        )}
        <BackButton top={insets.top + spacing.xs} />
      </Screen>
    );
  }

  const open = restaurant.isOpenNow;
  const statusLine = hoursText(restaurant);
  const tiles: { icon: IconName; value: string; label: string }[] = [
    { icon: 'time-outline', value: prepRange(restaurant.avgPrepMinutes), label: 'prep' },
  ];
  if (restaurant.deliveryEnabled) {
    tiles.push({ icon: 'bicycle-outline', value: formatMoney(restaurant.deliveryFeeCents), label: 'delivery' });
  }
  tiles.push({
    icon: 'bag-handle-outline',
    value: restaurant.minOrderCents > 0 ? formatMoney(restaurant.minOrderCents) : 'None',
    label: 'min order',
  });

  return (
    <Screen edges={['left', 'right']} padded={false} keyboardAvoiding={false}>
      <ScrollView
        ref={scrollRef}
        stickyHeaderIndices={[1]}
        onScroll={onScroll}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
        contentContainerStyle={{
          paddingBottom: insets.bottom + (cart.isEmpty ? spacing.xl : VIEW_CART_BAR_HEIGHT + spacing.xxl),
        }}
      >
        {/* 0: cover + info */}
        <View>
          <RemoteImage
            uri={restaurant.coverImageUrl}
            label={[...restaurant.cuisines, restaurant.name].join(' ')}
            dimmed={!open}
            iconSize={40}
            style={styles.cover}
            accessibilityLabel={`${restaurant.name} cover photo`}
          />
          <View style={styles.info}>
            <OfflineBanner error={restaurantQuery.error ?? menuQuery.error} />
            <View style={styles.titleRow}>
              <Avatar name={restaurant.name} imageUrl={assetUrl(restaurant.logoUrl)} size={56} />
              <View style={styles.titleText}>
                <Text style={styles.name} accessibilityRole="header">
                  {restaurant.name}
                </Text>
                <Text style={styles.cuisines}>{cuisineLine(restaurant)}</Text>
                <Text style={styles.cuisines}>{fulfillmentText(restaurant)}</Text>
              </View>
            </View>
            <View style={styles.statusRow}>
              <Ionicons name="star" size={16} color={colors.warning} />
              <Text style={styles.rating}>{ratingText(restaurant.rating)}</Text>
              <Text style={styles.dot}>·</Text>
              <Text style={[styles.hours, { color: open ? colors.successText : colors.errorText }]}>{open ? statusLine : 'Closed'}</Text>
            </View>
            <View style={styles.tiles}>
              {tiles.map((t) => (
                <InfoTile key={t.label} {...t} />
              ))}
            </View>
            {restaurant.description ? (
              <View>
                <Text style={styles.description} numberOfLines={expanded ? undefined : 3}>
                  {restaurant.description}
                </Text>
                {restaurant.description.length > 120 ? (
                  <TextLink
                    label={expanded ? 'Show less' : 'Read more'}
                    onPress={() => setExpanded((v) => !v)}
                    style={styles.readMore}
                  />
                ) : null}
              </View>
            ) : null}
            {restaurant.deliveryEnabled && restaurant.deliveryAreaNote ? (
              <Banner tone="neutral" icon="bicycle-outline" message={`Delivers to: ${restaurant.deliveryAreaNote}`} />
            ) : null}
            {!open ? (
              <Banner
                tone="warning"
                title={statusLine}
                message="You can look at the menu, but ordering opens when the restaurant does."
                testID="restaurant-closed"
              />
            ) : null}
          </View>
        </View>

        {/* 1: sticky category tabs */}
        <View style={styles.tabsBar}>
          {categories.length > 0 ? (
            <ScrollView
              ref={tabsRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabs}
              accessibilityRole="tablist"
              accessibilityLabel="Menu categories"
            >
              {categories.map((c) => (
                <View
                  key={c.id}
                  onLayout={(e) => {
                    pillX.current[c.id] = e.nativeEvent.layout.x;
                  }}
                >
                  <CategoryPill label={c.name} selected={current === c.id} onPress={() => selectCategory(c.id)} />
                </View>
              ))}
            </ScrollView>
          ) : null}
        </View>

        {/* 2: menu sections */}
        <View
          style={styles.sections}
          onLayout={(e) => {
            sectionsTop.current = e.nativeEvent.layout.y;
          }}
        >
          {menuQuery.isPending ? (
            <LoadingState variant="list" count={4} label="Loading menu" />
          ) : menuQuery.isError && !menuQuery.data ? (
            <ErrorState
              title="Couldn't load the menu"
              error={menuQuery.error}
              onRetry={() => void menuQuery.refetch()}
              retrying={menuQuery.isRefetching}
            />
          ) : categories.length === 0 ? (
            <EmptyState icon="fast-food-outline" title="No dishes yet" message="This restaurant hasn't added its menu." />
          ) : (
            categories.map((c) => (
              <View
                key={c.id}
                style={styles.section}
                onLayout={(e) => {
                  sectionY.current[c.id] = e.nativeEvent.layout.y;
                }}
              >
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  {c.name}
                </Text>
                {c.items.map((item, i) => (
                  <View key={item.id}>
                    {i > 0 ? <Divider /> : null}
                    <FoodRow
                      item={item}
                      onPress={() => router.push(`/(customer)/food/${item.id}`)}
                      onAdd={() => quickAdd(restaurant, item)}
                      addDisabled={!open}
                      testID={`food-row-${item.id}`}
                    />
                  </View>
                ))}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <BackButton top={insets.top + spacing.xs} />
      <ViewCartBar style={[styles.cartBar, { bottom: insets.bottom + spacing.sm }]} />
      {dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { padding: layout.screenPadding, paddingTop: 0 },
  center: { justifyContent: 'center' },
  back: { position: 'absolute', left: spacing.sm },
  cover: { width: '100%', aspectRatio: 2 },
  info: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  titleText: { flex: 1 },
  name: { ...typography.h1, color: colors.charcoal },
  cuisines: { ...typography.caption, color: colors.textSecondary },
  statusRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xxs },
  rating: { ...typography.bodyMedium, color: colors.charcoal },
  dot: { ...typography.body, color: colors.textMuted },
  hours: { ...typography.caption, fontFamily: fonts.medium },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tile: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 72,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xxs,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileValue: { ...typography.label, fontFamily: fonts.semibold, color: colors.charcoal },
  tileLabel: { ...typography.label, color: colors.textSecondary },
  description: { ...typography.body, color: colors.textSecondary },
  readMore: { alignSelf: 'flex-start' },
  tabsBar: {
    minHeight: TABS_HEIGHT,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabs: { paddingHorizontal: layout.screenPadding - spacing.sm, alignItems: 'flex-end' },
  sections: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md, gap: layout.sectionGap },
  section: { gap: spacing.xxs },
  sectionTitle: { ...typography.h2, color: colors.charcoal },
  cartBar: { position: 'absolute', left: layout.screenPadding, right: layout.screenPadding },
});
