// Catalog hooks (API_DOCUMENTATION §3): screen → hook → catalogApi → client.
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { catalogApi, type MenuItemFilters, type RestaurantFilters } from '../../api/catalog';
import { customerKeys } from './keys';

const PAGE_SIZE = 20;
// Catalog data changes rarely; open/closed flags come with each fetch.
const CATALOG_STALE = 60_000;

export function useCuisines() {
  return useQuery({
    queryKey: customerKeys.cuisines(),
    queryFn: catalogApi.cuisines,
    staleTime: 24 * 60 * 60 * 1000,
  });
}

/** Paged restaurant list with filters. `fetchNextPage` loads the next 20. */
export function useRestaurants(filters: RestaurantFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: customerKeys.restaurants(filters),
    queryFn: ({ pageParam }) => catalogApi.restaurants(filters, pageParam, PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta && last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined,
    staleTime: CATALOG_STALE,
    enabled,
    // A new filter keeps the old list on screen until the new one arrives.
    placeholderData: keepPreviousData,
  });
}

/** Paged dish list for Explore (Dishes tab). */
export function useBrowseMenuItems(filters: MenuItemFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: customerKeys.menuItems(filters),
    queryFn: ({ pageParam }) => catalogApi.menuItems(filters, pageParam, PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta && last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined,
    staleTime: CATALOG_STALE,
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useRestaurant(id: string | undefined) {
  return useQuery({
    queryKey: customerKeys.restaurant(id ?? ''),
    queryFn: () => catalogApi.restaurant(id!),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

export function useRestaurantMenu(id: string | undefined) {
  return useQuery({
    queryKey: customerKeys.menu(id ?? ''),
    queryFn: () => catalogApi.menu(id!),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

/**
 * Starts loading a restaurant or dish the moment it is tapped, so the next screen often opens
 * with its data already there.
 */
export function usePrefetchCatalog() {
  const qc = useQueryClient();
  return {
    restaurant(id: string) {
      void qc.prefetchQuery({ queryKey: customerKeys.restaurant(id), queryFn: () => catalogApi.restaurant(id), staleTime: 30_000 });
      void qc.prefetchQuery({ queryKey: customerKeys.menu(id), queryFn: () => catalogApi.menu(id), staleTime: 30_000 });
    },
    menuItem(id: string) {
      void qc.prefetchQuery({ queryKey: customerKeys.menuItem(id), queryFn: () => catalogApi.menuItem(id), staleTime: 30_000 });
    },
  };
}

export function useMenuItem(id: string | undefined) {
  return useQuery({
    queryKey: customerKeys.menuItem(id ?? ''),
    queryFn: () => catalogApi.menuItem(id!),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

/** Runs only for 2+ characters (server rule). Pass an already-debounced string. */
export function useSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: customerKeys.search(term.toLowerCase()),
    queryFn: () => catalogApi.search(term, 20),
    enabled: term.length >= 2,
    staleTime: CATALOG_STALE,
    placeholderData: (previous) => previous,
  });
}
