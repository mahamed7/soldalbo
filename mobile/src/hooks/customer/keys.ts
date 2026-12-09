// React Query keys for the customer portal. One place, so mutations invalidate the right caches.
import type { RestaurantFilters } from '../../api/catalog';

export const customerKeys = {
  catalog: ['catalog'] as const,
  cuisines: () => ['catalog', 'cuisines'] as const,
  restaurants: (filters: RestaurantFilters) => ['catalog', 'restaurants', filters] as const,
  featured: () => ['catalog', 'featured'] as const,
  restaurant: (id: string) => ['catalog', 'restaurant', id] as const,
  menu: (id: string) => ['catalog', 'menu', id] as const,
  popular: () => ['catalog', 'popular'] as const,
  offers: () => ['catalog', 'offers'] as const,
  menuItem: (id: string) => ['catalog', 'menu-item', id] as const,
  search: (q: string) => ['catalog', 'search', q] as const,

  orders: ['orders'] as const,
  orderList: (scope: 'active' | 'past') => ['orders', 'list', scope] as const,
  order: (id: string) => ['orders', 'detail', id] as const,

  addresses: () => ['me', 'addresses'] as const,
};
