// C6 Explore (UI_UX_GUIDE §7): full searchable, filterable, sortable directory for both
// Restaurants and Dishes. Typing 2+ characters searches both via GET /search (debounced 350 ms).
// Otherwise browses Restaurants (quick + sort + cuisine filters) or Dishes (popular/offers/price +
// cuisine filters) with infinite pagination.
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
  SegmentedControl,
} from '../../../src/components/ui';
import {
  FoodRow,
  OfflineBanner,
  RestaurantCard,
  VIEW_CART_BAR_HEIGHT,
  ViewCartBar,
  pluralize,
} from '../../../src/components/customer';
import type { MenuItemFilters, MenuItemSort, RestaurantFilters, RestaurantSort } from '../../../src/api/catalog';
import { CUISINES } from '../../../src/constants/cuisines';
import {
  useBrowseMenuItems,
  usePrefetchCatalog,
  useRestaurants,
  useSearch,
} from '../../../src/hooks/customer/useCatalog';
import { useDebouncedValue } from '../../../src/hooks/customer/useDebouncedValue';
import { useCart } from '../../../src/store/CartContext';
import { colors, layout, spacing, typography } from '../../../src/theme';
import type { MenuItem, RestaurantSummary } from '../../../src/types/api';

type BrowseTab = 'restaurants' | 'dishes';
type Quick = 'all' | 'open' | 'pickup' | 'delivery';

const QUICK: { key: Quick; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open now' },
  { key: 'pickup', label: 'Pickup' },
  { key: 'delivery', label: 'Delivery' },
];

const RESTAURANT_SORTS: { key: RestaurantSort; label: string }[] = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'rating', label: 'Top rated' },
  { key: 'fastest', label: 'Fastest' },
  { key: 'delivery_fee', label: 'Lowest fee' },
];

const DISH_SORTS: { key: MenuItemSort; label: string }[] = [
  { key: 'popular', label: 'Popular' },
  { key: 'price_asc', label: 'Lowest price' },
  { key: 'price_desc', label: 'Highest price' },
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
  const params = useLocalSearchParams<{
    focus?: string;
    cuisine?: string;
    tab?: string;
    quick?: string;
    offers?: string;
  }>();
  const cart = useCart();
  const prefetch = usePrefetchCatalog();
  const searchRef = useRef<TextInputInstance>(null);

  const [tab, setTab] = useState<BrowseTab>(params.tab === 'dishes' ? 'dishes' : 'restaurants');
  const [query, setQuery] = useState('');
  const [quick, setQuick] = useState<Quick>(params.quick === 'open' ? 'open' : 'all');
  const [sort, setSort] = useState<RestaurantSort>('recommended');
  const [dishSort, setDishSort] = useState<MenuItemSort>('popular');
  const [offersOnly, setOffersOnly] = useState(params.offers === '1');
  const [cuisine, setCuisine] = useState<string | undefined>(params.cuisine);
  const [refreshing, setRefreshing] = useState(false);

  // Home → Explore: apply shortcut params and clear them so the same shortcut works again next time.
  useEffect(() => {
    const next: Record<string, undefined> = {};
    let changed = false;
    if (params.cuisine) {
      setCuisine(params.cuisine);
      setTab('restaurants');
      next.cuisine = undefined;
      changed = true;
    }
    if (params.tab === 'dishes' || params.tab === 'restaurants') {
      setTab(params.tab);
      next.tab = undefined;
      changed = true;
    }
    if (params.quick === 'open' || params.quick === 'all') {
      setQuick(params.quick);
      next.quick = undefined;
      changed = true;
    }
    if (params.offers === '1' || params.offers === '0') {
      setOffersOnly(params.offers === '1');
      next.offers = undefined;
      changed = true;
    }
    if (changed) router.setParams(next);
  }, [params.cuisine, params.tab, params.quick, params.offers]);

  useEffect(() => {
    if (params.focus !== '1') return;
    const timer = setTimeout(() => searchRef.current?.focus(), 250);
    router.setParams({ focus: undefined });
    return () => clearTimeout(timer);
  }, [params.focus]);

  const debounced = useDebouncedValue(query, 350);
  const term = debounced.trim();
  const searching = term.length >= 2;

  const restaurantFilters = useMemo<RestaurantFilters>(
    () => ({
      cuisine,
      openNow: quick === 'open' || undefined,
      fulfillment: quick === 'pickup' || quick === 'delivery' ? quick : undefined,
      sort,
    }),
    [cuisine, quick, sort],
  );
  const dishFilters = useMemo<MenuItemFilters>(
    () => ({
      cuisine,
      offersOnly: offersOnly || undefined,
      sort: dishSort,
    }),
    [cuisine, offersOnly, dishSort],
  );

  const filtersActive =
    tab === 'restaurants'
      ? Boolean(cuisine) || quick !== 'all' || sort !== 'recommended'
      : Boolean(cuisine) || offersOnly || dishSort !== 'popular';

  const restaurantList = useRestaurants(restaurantFilters, !searching && tab === 'restaurants');
  const dishList = useBrowseMenuItems(dishFilters, !searching && tab === 'dishes');
  const search = useSearch(searching ? term : '');
  const active = searching ? search : tab === 'restaurants' ? restaurantList : dishList;

  const { rows, restaurantCount, dishCount } = useMemo(() => {
    if (searching) {
      const restaurants = (search.data?.restaurants ?? []).filter((r) => matches(r, restaurantFilters));
      const dishes = (search.data?.items ?? []).filter(
        (d) => !offersOnly || (d.compareAtPriceCents !== undefined && d.compareAtPriceCents > d.priceCents),
      );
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

    if (tab === 'dishes') {
      const items = dishList.data?.pages.flatMap((p) => p.data) ?? [];
      return {
        rows: items.map<Row>((d) => ({ type: 'dish', key: `d-${d.id}`, item: d })),
        restaurantCount: 0,
        dishCount: dishList.data?.pages[0]?.meta?.total ?? items.length,
      };
    }

    const restaurants = restaurantList.data?.pages.flatMap((p) => p.data) ?? [];
    return {
      rows: restaurants.map<Row>((r) => ({ type: 'restaurant', key: `r-${r.id}`, restaurant: r })),
      restaurantCount: restaurantList.data?.pages[0]?.meta?.total ?? restaurants.length,
      dishCount: 0,
    };
  }, [searching, search.data, restaurantList.data, dishList.data, restaurantFilters, tab, offersOnly]);

  const clearFilters = () => {
    setQuick('all');
    setSort('recommended');
    setOffersOnly(false);
    setDishSort('popular');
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

  const hasData = searching
    ? Boolean(search.data)
    : tab === 'restaurants'
      ? Boolean(restaurantList.data)
      : Boolean(dishList.data);

  const countText = searching
    ? `${pluralize(restaurantCount, 'restaurant')} · ${pluralize(dishCount, 'dish', 'dishes')}`
    : tab === 'dishes'
      ? pluralize(dishCount, 'dish', 'dishes')
      : pluralize(restaurantCount, 'restaurant');

  const listHeader = (
    <View style={styles.header}>
      {!searching && tab === 'restaurants' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {QUICK.map((q) => (
              <Chip key={q.key} label={q.label} selected={quick === q.key} onPress={() => setQuick(q.key)} />
            ))}
          </ScrollView>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            accessibilityLabel="Sort restaurants"
          >
            {RESTAURANT_SORTS.map((s) => (
              <Chip key={s.key} label={s.label} selected={sort === s.key} onPress={() => setSort(s.key)} />
            ))}
          </ScrollView>
        </>
      ) : !searching && tab === 'dishes' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          accessibilityLabel="Dish filters"
        >
          <Chip
            label="Special offers"
            icon="pricetag-outline"
            selected={offersOnly}
            onPress={() => setOffersOnly((v) => !v)}
            testID="explore-offers-chip"
          />
          {DISH_SORTS.map((s) => (
            <Chip key={s.key} label={s.label} selected={dishSort === s.key} onPress={() => setDishSort(s.key)} />
          ))}
        </ScrollView>
      ) : null}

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

  const paged = tab === 'restaurants' ? restaurantList : dishList;
  let empty: ReactElement;
  if (active.isPending && (searching || !hasData)) {
    empty = (
      <LoadingState
        variant={tab === 'dishes' ? 'list' : 'card'}
        count={3}
        label={tab === 'dishes' ? 'Loading dishes' : 'Loading restaurants'}
        style={styles.padded}
      />
    );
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
        icon={tab === 'dishes' ? 'fast-food-outline' : 'storefront-outline'}
        title={tab === 'dishes' ? 'No dishes match these filters' : 'No restaurants match your search'}
        message="Try another cuisine or remove a filter."
        actionLabel="Clear filters"
        onAction={clearFilters}
        testID="explore-empty"
      />
    );
  } else {
    empty = (
      <EmptyState
        icon={tab === 'dishes' ? 'fast-food-outline' : 'storefront-outline'}
        title={tab === 'dishes' ? 'No dishes yet' : 'No restaurants yet'}
        message="Restaurants and dishes in Borama will show up here soon."
        testID="explore-empty"
      />
    );
  }

  const renderItem = ({ item }: { item: Row }) => {
    if (item.type === 'heading') return <Text style={[styles.heading, styles.padded]}>{item.title}</Text>;
    if (item.type === 'restaurant') {
      return (
        <View style={styles.padded}>
          <RestaurantCard
            restaurant={item.restaurant}
            onPress={() => {
              prefetch.restaurant(item.restaurant.id);
              router.push(`/(customer)/restaurant/${item.restaurant.id}`);
            }}
          />
        </View>
      );
    }
    return (
      <View style={styles.padded}>
        <FoodRow
          item={item.item}
          onPress={() => {
            prefetch.menuItem(item.item.id);
            router.push(`/(customer)/food/${item.item.id}`);
          }}
        />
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
        {!searching ? (
          <SegmentedControl<BrowseTab>
            accessibilityLabel="Browse restaurants or dishes"
            value={tab}
            onChange={setTab}
            testID="explore-tab"
            options={[
              { value: 'restaurants', label: 'Restaurants' },
              { value: 'dishes', label: 'Dishes' },
            ]}
          />
        ) : null}
      </View>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={empty}
        ListFooterComponent={
          !searching && paged.isFetchingNextPage ? (
            <LoadingState variant="card" count={1} label="Loading more" style={styles.padded} />
          ) : undefined
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        onEndReached={() => {
          if (!searching && paged.hasNextPage && !paged.isFetchingNextPage) void paged.fetchNextPage();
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
