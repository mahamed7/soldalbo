// C5 Home (UI_UX_GUIDE §7): greeting + location chip, SearchBar (→ Explore), cuisine chips
// (→ Explore filtered), Special offers carousel, Featured restaurants, Popular meals and
// All restaurants nearby. Closed restaurants are shown as closed; they can be browsed, not ordered.
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import {
  Button,
  Chip,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SearchBar,
  SectionHeader,
  Skeleton,
  SkeletonGroup,
} from '../../../src/components/ui';
import {
  FoodCard,
  OfferBanner,
  OfflineBanner,
  RestaurantCard,
  RestaurantCardCompact,
  VIEW_CART_BAR_HEIGHT,
  ViewCartBar,
  greeting,
} from '../../../src/components/customer';
import { CUISINES } from '../../../src/constants/cuisines';
import {
  useFeaturedRestaurants,
  useOfferItems,
  usePopularItems,
  usePrefetchCatalog,
  useRestaurants,
} from '../../../src/hooks/customer/useCatalog';
import { useAuth } from '../../../src/hooks/useAuth';
import { NotificationBell } from '../../../src/components/NotificationBell';
import { useCart } from '../../../src/store/CartContext';
import { colors, layout, radius, spacing, typography } from '../../../src/theme';

const COPY = {
  location: 'Borama',
  subtitle: 'What are you craving today?',
  offers: 'Special offers',
  featured: 'Featured restaurants',
  popular: 'Popular meals',
  openNow: 'Open right now',
  emptyTitle: 'Closed for now',
  emptyMessage: 'No restaurants are open at this hour. Browse all places to see opening times.',
  browseAll: 'Browse all restaurants & dishes',
};

const OPEN_NOW_FILTERS = { openNow: true } as const;
const HOME_OPEN_LIMIT = 4;

function HorizontalSkeleton({ width, height }: { width: number; height: number }) {
  return (
    <SkeletonGroup style={styles.hRow}>
      <Skeleton width={width} height={height} radius={radius.lg} />
      <Skeleton width={width} height={height} radius={radius.lg} />
    </SkeletonGroup>
  );
}

export default function Home() {
  const { user } = useAuth();
  const cart = useCart();
  const { width } = useWindowDimensions();
  const offers = useOfferItems();
  const featured = useFeaturedRestaurants();
  const popular = usePopularItems();
  const openNow = useRestaurants(OPEN_NOW_FILTERS, true, HOME_OPEN_LIMIT);
  const [refreshing, setRefreshing] = useState(false);

  const firstName = user?.name.trim().split(/\s+/)[0] ?? '';
  const openRestaurants = openNow.data?.pages[0]?.data ?? [];
  const totalOpen = openNow.data?.pages[0]?.meta?.total ?? openRestaurants.length;
  const queries = [offers, featured, popular, openNow];
  const nothingLoaded = queries.every((q) => q.isError && !q.data);

  const refetchAll = async () => {
    setRefreshing(true);
    await Promise.allSettled([offers.refetch(), featured.refetch(), popular.refetch(), openNow.refetch()]);
    setRefreshing(false);
  };

  const prefetch = usePrefetchCatalog();
  const openRestaurant = (id: string) => {
    prefetch.restaurant(id);
    router.push(`/(customer)/restaurant/${id}`);
  };
  const openFood = (id: string) => {
    prefetch.menuItem(id);
    router.push(`/(customer)/food/${id}`);
  };
  const offerWidth = Math.min(340, width - layout.screenPadding * 2 - spacing.xl);

  const header = (
    <View style={styles.padded}>
      <View style={styles.topRow}>
        <View style={styles.location} accessible accessibilityLabel={`Location: ${COPY.location}`}>
          <Ionicons name="location-outline" size={18} color={colors.primary} />
          <Text style={styles.locationText}>{COPY.location}</Text>
        </View>
        <NotificationBell onPress={() => router.push('/(customer)/notifications')} />
      </View>
      <Text style={styles.greeting} accessibilityRole="header">
        {firstName ? `${greeting()}, ${firstName}` : greeting()}
      </Text>
      <Text style={styles.subtitle}>{COPY.subtitle}</Text>
      <SearchBar
        onPress={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { focus: '1' } })}
        style={styles.search}
        testID="home-search"
      />
    </View>
  );

  if (nothingLoaded) {
    return (
      <Screen edges={['top', 'left', 'right']} scroll contentContainerStyle={styles.errorWrap}>
        {header}
        <ErrorState
          error={openNow.error}
          onRetry={() => void refetchAll()}
          retrying={refreshing}
          style={styles.flexCenter}
          testID="home-error"
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']} padded={false} keyboardAvoiding={false}>
      <ScrollView
        style={styles.flexCenter}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refetchAll} colors={[colors.primary]} tintColor={colors.primary} />
        }
        contentContainerStyle={[styles.content, !cart.isEmpty && styles.contentWithCart]}
      >
      {header}

      <OfflineBanner error={openNow.error ?? offers.error} style={styles.padded} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hRow}
        accessibilityLabel="Browse by cuisine"
      >
        {CUISINES.map((c) => (
          <Chip
            key={c.key}
            label={c.label}
            onPress={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { cuisine: c.key, tab: 'restaurants' } })}
          />
        ))}
      </ScrollView>

      {offers.isPending ? (
        <View style={styles.section}>
          <SectionHeader title={COPY.offers} style={styles.padded} />
          <HorizontalSkeleton width={offerWidth} height={148} />
        </View>
      ) : offers.data && offers.data.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title={COPY.offers}
            onAction={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { tab: 'dishes', offers: '1' } })}
            style={styles.padded}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {offers.data.map((item) => (
              <OfferBanner key={item.id} item={item} width={offerWidth} onPress={() => openFood(item.id)} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {featured.isPending ? (
        <View style={styles.section}>
          <SectionHeader title={COPY.featured} style={styles.padded} />
          <HorizontalSkeleton width={240} height={200} />
        </View>
      ) : featured.data && featured.data.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title={COPY.featured}
            onAction={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { tab: 'restaurants', quick: 'all' } })}
            style={styles.padded}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {featured.data.map((r) => (
              <RestaurantCardCompact key={r.id} restaurant={r} onPress={() => openRestaurant(r.id)} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {popular.isPending ? (
        <View style={styles.section}>
          <SectionHeader title={COPY.popular} style={styles.padded} />
          <HorizontalSkeleton width={160} height={240} />
        </View>
      ) : popular.data && popular.data.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title={COPY.popular}
            actionLabel="All dishes"
            onAction={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { tab: 'dishes', offers: '0' } })}
            style={styles.padded}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {popular.data.map((item) => (
              <FoodCard key={item.id} item={item} onPress={() => openFood(item.id)} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View style={[styles.section, styles.padded]}>
        <SectionHeader
          title={COPY.openNow}
          onAction={
            totalOpen > openRestaurants.length
              ? () => router.push({ pathname: '/(customer)/(tabs)/explore', params: { tab: 'restaurants', quick: 'open' } })
              : undefined
          }
        />
        {openNow.isPending ? (
          <LoadingState variant="card" count={2} label="Loading open restaurants" />
        ) : openNow.isError && openRestaurants.length === 0 ? (
          <ErrorState error={openNow.error} onRetry={() => void openNow.refetch()} retrying={openNow.isRefetching} />
        ) : openRestaurants.length === 0 ? (
          <EmptyState
            icon="time-outline"
            title={COPY.emptyTitle}
            message={COPY.emptyMessage}
            actionLabel={COPY.browseAll}
            onAction={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { tab: 'restaurants', quick: 'all' } })}
          />
        ) : (
          <View style={styles.list}>
            {openRestaurants.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} onPress={() => openRestaurant(r.id)} />
            ))}
            <Button
              title={COPY.browseAll}
              variant="outline"
              onPress={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { tab: 'restaurants', quick: 'all' } })}
              testID="home-browse-all"
            />
          </View>
        )}
      </View>

      </ScrollView>
      {/* Floating bar above the tab bar; the content gets bottom padding so nothing hides behind it. */}
      <ViewCartBar style={styles.cartBar} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: layout.sectionGap },
  contentWithCart: { paddingBottom: VIEW_CART_BAR_HEIGHT + spacing.xxl },
  padded: { paddingHorizontal: layout.screenPadding },
  errorWrap: { gap: spacing.xl },
  flexCenter: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  location: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: 40,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  },
  locationText: { ...typography.bodyMedium, color: colors.charcoal },
  greeting: { ...typography.h1, color: colors.charcoal },
  subtitle: { ...typography.body, color: colors.textSecondary },
  search: { marginTop: spacing.md },
  section: { gap: spacing.sm },
  hRow: { paddingHorizontal: layout.screenPadding, gap: layout.cardGap, flexDirection: 'row' },
  list: { gap: layout.cardGap },
  cartBar: { position: 'absolute', left: layout.screenPadding, right: layout.screenPadding, bottom: spacing.sm },
});
