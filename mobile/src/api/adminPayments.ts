// Admin payments (API_DOCUMENTATION §6.3). Owner: Main Agent.
// Payments are verified by hand: the admin checks their own merchant account or SMS, then
// confirms. Nothing here talks to ZAAD or eDahab.
import type { PaymentMethod, PaymentStatus } from '../constants/payment';
import type { Order, Payment } from '../types/api';
import { api } from './client';

export type AdminPayment = Payment & {
  order?: Pick<Order, 'id' | 'orderNumber' | 'status' | 'totalCents' | 'fulfillmentType'> & {
    customer?: { id: string; name: string; phone: string };
  };
};

export const adminPaymentsApi = {
  list: (params: {
    status?: PaymentStatus;
    method?: PaymentMethod;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) => api.get<AdminPayment[]>('/admin/payments', params),

  get: (id: string) => api.get<AdminPayment>(`/admin/payments/${id}`).then((r) => r.data),

  confirm: (id: string, note?: string) =>
    api.post<AdminPayment>(`/admin/payments/${id}/confirm`, { note }).then((r) => r.data),

  reject: (id: string, reason: string) =>
    api.post<AdminPayment>(`/admin/payments/${id}/reject`, { reason }).then((r) => r.data),

  markRefunded: (id: string, note: string) =>
    api.post<AdminPayment>(`/admin/payments/${id}/mark-refunded`, { note }).then((r) => r.data),
};
