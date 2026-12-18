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
  all: 'All restaurants nearby',
  emptyTitle: 'No restaurants yet',
  emptyMessage: 'Restaurants in Borama will show up here soon.',
  more: 'Show more restaurants',
};

const NO_FILTERS = {};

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
  const all = useRestaurants(NO_FILTERS);
  const [refreshing, setRefreshing] = useState(false);

  const firstName = user?.name.trim().split(/\s+/)[0] ?? '';
  const restaurants = all.data?.pages.flatMap((p) => p.data) ?? [];
  const queries = [offers, featured, popular, all];
  const nothingLoaded = queries.every((q) => q.isError && !q.data);

  const refetchAll = async () => {
    setRefreshing(true);
    await Promise.allSettled([offers.refetch(), featured.refetch(), popular.refetch(), all.refetch()]);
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
          error={all.error}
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

      <OfflineBanner error={all.error ?? offers.error} style={styles.padded} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hRow}
        accessibilityLabel="Cuisines"
      >
        <Chip label="All" selected onPress={() => router.push('/(customer)/(tabs)/explore')} />
        {CUISINES.map((c) => (
          <Chip
            key={c.key}
            label={c.label}
            onPress={() => router.push({ pathname: '/(customer)/(tabs)/explore', params: { cuisine: c.key } })}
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
          <SectionHeader title={COPY.offers} style={styles.padded} />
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
          <SectionHeader title={COPY.featured} onAction={() => router.push('/(customer)/(tabs)/explore')} style={styles.padded} />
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
          <SectionHeader title={COPY.popular} style={styles.padded} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {popular.data.map((item) => (
              <FoodCard key={item.id} item={item} onPress={() => openFood(item.id)} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View style={[styles.section, styles.padded]}>
        <SectionHeader title={COPY.all} />
        {all.isPending ? (
          <LoadingState variant="card" count={2} label="Loading restaurants" />
        ) : all.isError && restaurants.length === 0 ? (
          <ErrorState error={all.error} onRetry={() => void all.refetch()} retrying={all.isRefetching} />
        ) : restaurants.length === 0 ? (
          <EmptyState icon="storefront-outline" title={COPY.emptyTitle} message={COPY.emptyMessage} />
        ) : (
          <View style={styles.list}>
            {restaurants.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} onPress={() => openRestaurant(r.id)} />
            ))}
            {all.hasNextPage ? (
              <Button
                title={COPY.more}
                variant="outline"
                onPress={() => void all.fetchNextPage()}
                loading={all.isFetchingNextPage}
              />
            ) : null}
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
