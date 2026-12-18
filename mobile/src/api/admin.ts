// Admin portal API (API_DOCUMENTATION §6.1, §6.4–§6.8). Owner: Subagent 4 (admin-screens).
// Orders and payments live in adminOrders.ts / adminPayments.ts (Main Agent).
// Every route is scoped by the admin's token: never send a restaurant id.
import { Platform } from 'react-native';
import type { ApiMeta, MenuItem, Order, Restaurant, RestaurantSummary, User } from '../types/api';
import { api } from './client';

// ─── Types the shared types file does not have ──────────────────────────────

export interface DashboardToday {
  totalOrders: number;
  /** Completed orders whose payment is confirmed. */
  revenueCents: number;
  pending: number;
  completed: number;
  cancelledOrRejected: number;
}

export interface SalesDay {
  /** 'YYYY-MM-DD' in the restaurant's time zone. */
  date: string;
  orders: number;
  revenueCents: number;
}

export interface DashboardData {
  today: DashboardToday;
  /** Oldest first, today last, zero-filled. */
  salesByDay: SalesDay[];
  /** Newest 5 orders (summary, no statusHistory). */
  recentOrders: Order[];
}

export interface AdminCategory {
  id: string;
  name: string;
  sortOrder: number;
  itemCount: number;
}

export interface MenuItemListParams {
  categoryId?: string;
  search?: string;
  availability?: 'available' | 'unavailable';
}

export interface MenuItemBody {
  name: string;
  description?: string;
  priceCents: number;
  /** null removes the original price. */
  compareAtPriceCents?: number | null;
  categoryId: string;
  imageUrl?: string;
  isAvailable?: boolean;
}

export interface CustomerRef {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

export interface CustomerStats {
  orderCount: number;
  /** Completed orders only. */
  totalSpentCents: number;
  lastOrderAt: string;
}

export interface CustomerSummary extends CustomerStats {
  customer: CustomerRef;
}

export interface CustomerDetail {
  customer: CustomerRef;
  stats: CustomerStats;
  /** This restaurant's orders only (summary, newest first). */
  orders: Order[];
}

export interface AdminProfile {
  user: User;
  restaurant: RestaurantSummary;
}

export interface RestaurantProfileBody {
  name?: string;
  description?: string;
  coverImageUrl?: string;
  logoUrl?: string;
  cuisines?: string[];
  phone?: string;
  /** '' clears it. */
  email?: string;
  address?: { city?: string; district?: string; street?: string; landmark?: string };
  openingHours?: { day: number; open?: string; close?: string; closed: boolean }[];
}

export interface FulfillmentBody {
  pickupEnabled?: boolean;
  deliveryEnabled?: boolean;
  deliveryFeeCents?: number;
  minOrderCents?: number;
  deliveryAreaNote?: string;
  avgPrepMinutes?: number;
}

export interface PaymentMethodsBody {
  zaad?: { enabled: boolean; merchantNumber?: string };
  edahab?: { enabled: boolean; merchantNumber?: string };
  cash?: { enabled: boolean };
}

/** A picked image, as expo-image-picker gives it. */
export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

export interface Paged<T> {
  items: T[];
  meta?: ApiMeta;
}

// ─── Calls ──────────────────────────────────────────────────────────────────

export const adminApi = {
  dashboard: (days = 7) =>
    api.get<DashboardData>('/admin/dashboard', { days }).then((r) => r.data),

  // Menu items
  listMenuItems: (params: MenuItemListParams = {}) =>
    api.get<MenuItem[]>('/admin/menu-items', params).then((r) => r.data),
  getMenuItem: (id: string) => api.get<MenuItem>(`/admin/menu-items/${id}`).then((r) => r.data),
  createMenuItem: (body: MenuItemBody) =>
    api.post<MenuItem>('/admin/menu-items', body).then((r) => r.data),
  updateMenuItem: (id: string, body: Partial<MenuItemBody>) =>
    api.patch<MenuItem>(`/admin/menu-items/${id}`, body).then((r) => r.data),
  setMenuItemAvailability: (id: string, isAvailable: boolean) =>
    api
      .patch<MenuItem>(`/admin/menu-items/${id}/availability`, { isAvailable })
      .then((r) => r.data),
  /** Soft delete: past orders keep their copy of the item. */
  deleteMenuItem: (id: string) => api.delete<object>(`/admin/menu-items/${id}`).then(() => undefined),

  // Categories
  listCategories: () => api.get<AdminCategory[]>('/admin/menu-categories').then((r) => r.data),
  createCategory: (body: { name: string; sortOrder?: number }) =>
    api.post<AdminCategory>('/admin/menu-categories', body).then((r) => r.data),
  updateCategory: (id: string, body: { name?: string; sortOrder?: number }) =>
    api.patch<AdminCategory>(`/admin/menu-categories/${id}`, body).then((r) => r.data),
  /** 409 CONFLICT while the category still has items. */
  deleteCategory: (id: string) =>
    api.delete<object>(`/admin/menu-categories/${id}`).then(() => undefined),

  /**
   * Multipart upload, field "image" (JPEG/PNG/WebP, max 3 MB) → { url } (relative; use assetUrl()).
   * The explicit multipart Content-Type stops axios from JSON-encoding the FormData (the client's
   * default is application/json); React Native adds the boundary itself.
   */
  uploadImage: async (file: UploadFile, onProgress?: (fraction: number) => void) => {
    const form = new FormData();
    if (Platform.OS === 'web') {
      // Browsers need the file's bytes: an object would be sent as the text "[object Object]".
      const blob = await (await fetch(file.uri)).blob();
      form.append('image', blob, file.name);
    } else {
      // React Native's FormData takes { uri, name, type } for files.
      form.append('image', file as unknown as Blob);
    }
    return api
      .post<{ url: string }>('/admin/uploads', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60_000,
        onUploadProgress: onProgress
          ? (e) => {
              if (e.total) onProgress(Math.min(1, e.loaded / e.total));
            }
          : undefined,
      })
      .then((r) => r.data);
  },

  // Restaurant settings
  getRestaurant: () => api.get<Restaurant>('/admin/restaurant').then((r) => r.data),
  updateRestaurant: (body: RestaurantProfileBody) =>
    api.patch<Restaurant>('/admin/restaurant', body).then((r) => r.data),
  setAcceptingOrders: (isAcceptingOrders: boolean) =>
    api.patch<Restaurant>('/admin/restaurant/availability', { isAcceptingOrders }).then((r) => r.data),
  updateFulfillment: (body: FulfillmentBody) =>
    api.patch<Restaurant>('/admin/restaurant/fulfillment', body).then((r) => r.data),
  /** At least one method must stay enabled; an enabled wallet needs its PUBLIC merchant number. */
  updatePaymentMethods: (body: PaymentMethodsBody) =>
    api.patch<Restaurant>('/admin/restaurant/payment-methods', body).then((r) => r.data),

  // Customers (only people who ordered here)
  listCustomers: (params: { search?: string; page?: number; limit?: number }) =>
    api
      .get<CustomerSummary[]>('/admin/customers', params)
      .then((r): Paged<CustomerSummary> => ({ items: r.data, meta: r.meta })),
  getCustomer: (id: string) =>
    api.get<CustomerDetail>(`/admin/customers/${id}`).then((r) => r.data),

  // Admin profile
  getProfile: () => api.get<AdminProfile>('/admin/profile').then((r) => r.data),
  updateProfile: (body: { name?: string; phone?: string; email?: string }) =>
    api.patch<{ user: User }>('/admin/profile', body).then((r) => r.data.user),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    // New tokens for this device; the server signs out every other device.
    api.patch<{ accessToken: string; refreshToken: string }>('/admin/profile/password', body).then((r) => r.data),
};
