// Admin orders (API_DOCUMENTATION §6.2). Owner: Main Agent.
import type { OrderStatus } from '../constants/orderStatus';
import type { ApiMeta, Order } from '../types/api';
import { api } from './client';

export interface AdminOrderCounts {
  pending: number;
  accepted: number;
  preparing: number;
  ready: number;
  completed: number;
  cancelled: number;
}

export interface AdminOrderList {
  orders: Order[];
  meta?: ApiMeta;
  counts: AdminOrderCounts;
}

export type AdminStatusChange =
  | 'preparing'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';

export const adminOrdersApi = {
  /** status: one status, a comma list, or 'active'. search: order number or customer phone. */
  list: async (params: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminOrderList> => {
    const r = await api.get<{ orders: Order[]; counts: AdminOrderCounts }>('/admin/orders', params);
    return { orders: r.data.orders, counts: r.data.counts, meta: r.meta };
  },

  get: (id: string) => api.get<Order>(`/admin/orders/${id}`).then((r) => r.data),

  accept: (id: string, estimatedReadyMinutes?: number) =>
    api.post<Order>(`/admin/orders/${id}/accept`, { estimatedReadyMinutes }).then((r) => r.data),

  reject: (id: string, reason: string) =>
    api.post<Order>(`/admin/orders/${id}/reject`, { reason }).then((r) => r.data),

  /** completed needs a confirmed payment; for cash pass confirmCashReceived: true. */
  updateStatus: (
    id: string,
    body: { status: AdminStatusChange; note?: string; reason?: string; confirmCashReceived?: boolean },
  ) => api.patch<Order>(`/admin/orders/${id}/status`, body).then((r) => r.data),
};

export type { OrderStatus };
