// C6 Explore (UI_UX_GUIDE §7): SearchBar (auto-focus when opened from Home), quick filters
// All · Open now · Pickup · Delivery, cuisine pills, results count and the list.
// Typing 2+ characters searches restaurants and dishes via GET /search (debounced 350 ms; the
// quick/cuisine filters also apply to the restaurant results). Otherwise GET /restaurants with
// the filters, paged on scroll.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';
import {
  Chip,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SearchBar,
} from '../../../src/components/ui';
import {
  FoodRow,
  OfflineBanner,
  RestaurantCard,
  VIEW_CART_BAR_HEIGHT,
  ViewCartBar,
  pluralize,
} from '../../../src/components/customer';
import type { RestaurantFilters } from '../../../src/api/catalog';
import { CUISINES } from '../../../src/constants/cuisines';
import { usePrefetchCatalog, useRestaurants, useSearch } from '../../../src/hooks/customer/useCatalog';
import { useDebouncedValue } from '../../../src/hooks/customer/useDebouncedValue';
import { useCart } from '../../../src/store/CartContext';
import { colors, layout, spacing, typography } from '../../../src/theme';
import type { MenuItem, RestaurantSummary } from '../../../src/types/api';

type Quick = 'all' | 'open' | 'pickup' | 'delivery';

const QUICK: { key: Quick; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open now' },
  { key: 'pickup', label: 'Pickup' },
  { key: 'delivery', label: 'Delivery' },
];

type Row =
  | { type: 'heading'; key: string; title: string }
  | { type: 'restaurant'; key: string; restaurant: RestaurantSummary }
  | { type: 'dish'; key: string; item: MenuItem };

function matches(r: RestaurantSummary, filters: RestaurantFilters) {
  if (filters.cuisine && !r.cuisines.includes(filters.cuisine)) return false;
  if (filters.openNow && !r.isOpenNow) return false;
  if (filters.fulfillment === 'pickup' && !r.pickupEnabled) return false;
  if (filters.fulfillment === 'delivery' && !r.deliveryEnabled) return false;
  return true;
}

export default function Explore() {
  const params = useLocalSearchParams<{ focus?: string; cuisine?: string }>();
  const cart = useCart();
  const prefetch = usePrefetchCatalog();
  const searchRef = useRef<TextInputInstance>(null);
  const [query, setQuery] = useState('');
  const [quick, setQuick] = useState<Quick>('all');
  const [cuisine, setCuisine] = useState<string | undefined>(params.cuisine);
  const [prevCuisineParam, setPrevCuisineParam] = useState(params.cuisine);
  if (params.cuisine !== prevCuisineParam) {
    setPrevCuisineParam(params.cuisine);
    if (params.cuisine) setCuisine(params.cuisine);
  }
  const [refreshing, setRefreshing] = useState(false);

  // Home → Explore: apply the chosen cuisine / focus the search box, then forget the param so
  // the same shortcut works again next time.
  useEffect(() => {
    if (params.cuisine) router.setParams({ cuisine: undefined });
  }, [params.cuisine]);
  useEffect(() => {
    if (params.focus !== '1') return;
    const timer = setTimeout(() => searchRef.current?.focus(), 250);
    router.setParams({ focus: undefined });
    return () => clearTimeout(timer);
  }, [params.focus]);

  const debounced = useDebouncedValue(query, 350);
  const term = debounced.trim();
  const searching = term.length >= 2;

  const filters = useMemo<RestaurantFilters>(
    () => ({
      cuisine,
      openNow: quick === 'open' || undefined,
      fulfillment: quick === 'pickup' || quick === 'delivery' ? quick : undefined,
    }),
    [cuisine, quick],
  );
  const filtersActive = Boolean(cuisine) || quick !== 'all';

  const list = useRestaurants(filters, !searching);
  const search = useSearch(searching ? term : '');
  const active = searching ? search : list;

  const { rows, restaurantCount, dishCount } = useMemo(() => {
    if (searching) {
      const restaurants = (search.data?.restaurants ?? []).filter((r) => matches(r, filters));
      const dishes = search.data?.items ?? [];
      const out: Row[] = [];
      if (restaurants.length) {
        out.push({ type: 'heading', key: 'h-restaurants', title: 'Restaurants' });
        restaurants.forEach((r) => out.push({ type: 'restaurant', key: `r-${r.id}`, restaurant: r }));
      }
      if (dishes.length) {
        out.push({ type: 'heading', key: 'h-dishes', title: 'Dishes' });
        dishes.forEach((d) => out.push({ type: 'dish', key: `d-${d.id}`, item: d }));
      }
      return { rows: out, restaurantCount: restaurants.length, dishCount: dishes.length };
    }
    const restaurants = list.data?.pages.flatMap((p) => p.data) ?? [];
    return {
      rows: restaurants.map<Row>((r) => ({ type: 'restaurant', key: `r-${r.id}`, restaurant: r })),
      restaurantCount: list.data?.pages[0]?.meta?.total ?? restaurants.length,
      dishCount: 0,
    };
  }, [searching, search.data, list.data, filters]);

  const clearFilters = () => {
    setQuick('all');
    setCuisine(undefined);
  };
  const clearAll = () => {
    clearFilters();
    setQuery('');
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await active.refetch().catch(() => {});
    setRefreshing(false);
  }, [active]);

  const hasData = searching ? Boolean(search.data) : Boolean(list.data);
  const countText = searching
    ? `${pluralize(restaurantCount, 'restaurant')} · ${pluralize(dishCount, 'dish', 'dishes')}`
    : pluralize(restaurantCount, 'restaurant');

  const listHeader = (
    <View style={styles.header}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {QUICK.map((q) => (
          <Chip key={q.key} label={q.label} selected={quick === q.key} onPress={() => setQuick(q.key)} />
        ))}
      </ScrollView>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityLabel="Cuisines"
      >
        {CUISINES.map((c) => (
          <Chip
            key={c.key}
            label={c.label}
            selected={cuisine === c.key}
            onPress={() => setCuisine(cuisine === c.key ? undefined : c.key)}
          />
        ))}
      </ScrollView>
      <OfflineBanner error={active.error} style={styles.padded} />
      {query.trim().length === 1 ? (
        <Text style={[styles.count, styles.padded]}>Type at least 2 characters to search.</Text>
      ) : hasData && rows.length > 0 ? (
        <Text style={[styles.count, styles.padded]} accessibilityLiveRegion="polite">
          {countText}
        </Text>
      ) : null}
    </View>
  );

  let empty: ReactElement;
  if (active.isPending && (searching || !list.data)) {
    empty = <LoadingState variant="card" count={3} label="Loading restaurants" style={styles.padded} />;
  } else if (active.isError && !hasData) {
    empty = (
      <ErrorState
        error={active.error}
        onRetry={() => void active.refetch()}
        retrying={active.isRefetching}
        testID="explore-error"
      />
    );
  } else if (searching) {
    empty = (
      <EmptyState
        icon="search-outline"
        title={`No results for “${term}”`}
        message={filtersActive ? 'Try removing a filter or another spelling.' : 'Try another dish or restaurant name.'}
        actionLabel={filtersActive ? 'Clear filters' : 'Clear search'}
        onAction={filtersActive ? clearFilters : clearAll}
        testID="explore-no-results"
      />
    );
  } else if (filtersActive) {
    empty = (
      <EmptyState
        icon="storefront-outline"
        title="No restaurants match your search"
        message="Try another cuisine or remove a filter."
        actionLabel="Clear filters"
        onAction={clearFilters}
        testID="explore-empty"
      />
    );
  } else {
    empty = (
      <EmptyState
        icon="storefront-outline"
        title="No restaurants yet"
        message="Restaurants in Borama will show up here soon."
        testID="explore-empty"
      />
    );
  }

  const renderItem = ({ item }: { item: Row }) => {
    if (item.type === 'heading') return <Text style={[styles.heading, styles.padded]}>{item.title}</Text>;
    if (item.type === 'restaurant') {
      return (
        <View style={styles.padded}>
          <RestaurantCard restaurant={item.restaurant} onPress={() => {
            prefetch.restaurant(item.restaurant.id);
            router.push(`/(customer)/restaurant/${item.restaurant.id}`);
          }} />
        </View>
      );
    }
    return (
      <View style={styles.padded}>
        <FoodRow item={item.item} onPress={() => {
          prefetch.menuItem(item.item.id);
          router.push(`/(customer)/food/${item.item.id}`);
        }} />
        {item.item.restaurantName ? <Text style={styles.dishRestaurant}>{item.item.restaurantName}</Text> : null}
      </View>
    );
  };

  return (
    <Screen edges={['top', 'left', 'right']} padded={false} keyboardAvoiding={false}>
      <View style={styles.top}>
        <Text style={styles.title} accessibilityRole="header">
          Explore
        </Text>
        <SearchBar
          ref={searchRef}
          value={query}
          onChangeText={setQuery}
          onSubmit={(t) => setQuery(t)}
          testID="explore-search"
        />
      </View>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={empty}
        ListFooterComponent={
          !searching && list.isFetchingNextPage ? (
            <LoadingState variant="card" count={1} label="Loading more" style={styles.padded} />
          ) : undefined
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        onEndReached={() => {
          if (!searching && list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
        contentContainerStyle={[styles.listContent, !cart.isEmpty && styles.listWithCart]}
      />
      <ViewCartBar style={styles.cartBar} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm },
  title: { ...typography.h1, color: colors.charcoal },
  header: { gap: spacing.sm, paddingBottom: spacing.sm },
  chips: { paddingHorizontal: layout.screenPadding, gap: spacing.xs, flexDirection: 'row' },
  padded: { paddingHorizontal: layout.screenPadding },
  count: { ...typography.caption, color: colors.textSecondary },
  heading: { ...typography.h2, color: colors.charcoal, marginTop: spacing.xs },
  dishRestaurant: { ...typography.caption, color: colors.textSecondary, marginTop: -spacing.xs },
  separator: { height: layout.cardGap },
  listContent: { paddingBottom: spacing.xl, flexGrow: 1 },
  listWithCart: { paddingBottom: VIEW_CART_BAR_HEIGHT + spacing.xxl },
  cartBar: { position: 'absolute', left: layout.screenPadding, right: layout.screenPadding, bottom: spacing.sm },
});
