// Public catalog (API_DOCUMENTATION §3). Owner: Subagent 1 (customer-screens).
// Shapes match server/src/utils/serialize.js and services/catalog.service.js.
import type { FulfillmentType } from '../constants/orderStatus';
import type { ApiMeta, MenuItem, Restaurant, RestaurantSummary } from '../types/api';
import { api } from './client';

export interface Cuisine {
  key: string;
  label: string;
}

export interface MenuCategoryWithItems {
  id: string;
  name: string;
  items: MenuItem[];
}

export interface RestaurantMenu {
  categories: MenuCategoryWithItems[];
}

/** GET /menu-items/:id — the item plus its restaurant (summary, includes isOpenNow). */
export type MenuItemDetail = Omit<MenuItem, 'restaurant'> & { restaurant: RestaurantSummary };

export interface SearchResults {
  restaurants: RestaurantSummary[];
  items: MenuItem[];
}

export interface RestaurantFilters {
  search?: string;
  cuisine?: string;
  fulfillment?: FulfillmentType;
  openNow?: boolean;
}

export interface Page<T> {
  data: T[];
  meta?: ApiMeta;
}

/** Drops empty filters so the query string only carries what is set (openNow only when true). */
function restaurantParams(filters: RestaurantFilters, page: number, limit: number) {
  const params: Record<string, string | number> = { page, limit };
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.cuisine) params.cuisine = filters.cuisine;
  if (filters.fulfillment) params.fulfillment = filters.fulfillment;
  if (filters.openNow) params.openNow = 'true';
  return params;
}

export const catalogApi = {
  cuisines: () => api.get<Cuisine[]>('/meta/cuisines').then((r) => r.data),

  restaurants: (filters: RestaurantFilters = {}, page = 1, limit = 20): Promise<Page<RestaurantSummary>> =>
    api.get<RestaurantSummary[]>('/restaurants', restaurantParams(filters, page, limit)),

  featured: (limit = 10) =>
    api.get<RestaurantSummary[]>('/restaurants/featured', { limit }).then((r) => r.data),

  restaurant: (id: string) => api.get<Restaurant>(`/restaurants/${id}`).then((r) => r.data),

  menu: (id: string) => api.get<RestaurantMenu>(`/restaurants/${id}/menu`).then((r) => r.data),

  popular: (limit = 10) =>
    api.get<MenuItem[]>('/menu-items/popular', { limit }).then((r) => r.data),

  offers: (limit = 10) => api.get<MenuItem[]>('/menu-items/offers', { limit }).then((r) => r.data),

  menuItem: (id: string) => api.get<MenuItemDetail>(`/menu-items/${id}`).then((r) => r.data),

  /** `q` must be at least 2 characters (server rule). */
  search: (q: string, limit = 20) =>
    api.get<SearchResults>('/search', { q: q.trim(), limit }).then((r) => r.data),
};
