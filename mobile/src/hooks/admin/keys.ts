// React Query keys for the admin portal. Everything starts with 'admin', so one
// invalidateQueries({ queryKey: adminKeys.all }) refreshes the whole portal after an action.
import type { QueryClient } from '@tanstack/react-query';

export interface OrderFilters {
  status?: string;
  search?: string;
}

export interface PaymentFilters {
  status?: string;
  method?: string;
}

export const adminKeys = {
  all: ['admin'] as const,
  dashboard: () => ['admin', 'dashboard'] as const,

  orders: () => ['admin', 'orders'] as const,
  orderList: (f: OrderFilters) => ['admin', 'orders', 'list', f] as const,
  order: (id: string) => ['admin', 'orders', 'detail', id] as const,
  pendingCount: () => ['admin', 'orders', 'pendingCount'] as const,

  payments: () => ['admin', 'payments'] as const,
  paymentList: (f: PaymentFilters) => ['admin', 'payments', 'list', f] as const,
  payment: (id: string) => ['admin', 'payments', 'detail', id] as const,
  toVerifyCount: () => ['admin', 'payments', 'toVerifyCount'] as const,

  menuItems: () => ['admin', 'menu', 'items'] as const,
  menuItem: (id: string) => ['admin', 'menu', 'items', 'detail', id] as const,
  categories: () => ['admin', 'menu', 'categories'] as const,

  restaurant: () => ['admin', 'restaurant'] as const,

  customers: () => ['admin', 'customers'] as const,
  customerList: (search: string) => ['admin', 'customers', 'list', search] as const,
  customer: (id: string) => ['admin', 'customers', 'detail', id] as const,

  profile: () => ['admin', 'profile'] as const,
};

/** After an order or payment action: orders, payments, dashboard and customers all change. */
export function invalidateOrderData(qc: QueryClient) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: adminKeys.orders() }),
    qc.invalidateQueries({ queryKey: adminKeys.payments() }),
    qc.invalidateQueries({ queryKey: adminKeys.dashboard() }),
    qc.invalidateQueries({ queryKey: adminKeys.customers() }),
  ]);
}

/** Next page number from the API meta, or undefined on the last page. */
export function nextPage(meta?: { page: number; totalPages: number }) {
  return meta && meta.page < meta.totalPages ? meta.page + 1 : undefined;
}
