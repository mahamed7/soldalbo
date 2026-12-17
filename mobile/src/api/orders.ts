// Customer orders (API_DOCUMENTATION §5). Owner: Main Agent.
import type { FulfillmentType } from '../constants/orderStatus';
import type { PaymentMethod } from '../constants/payment';
import type { Address, Order } from '../types/api';
import { api } from './client';

export interface PlaceOrderBody {
  restaurantId: string;
  items: { menuItemId: string; quantity: number; specialInstructions?: string }[];
  fulfillmentType: FulfillmentType;
  deliveryAddress?: Omit<Address, 'id' | 'isDefault'>;
  contact: { name: string; phone: string };
  paymentMethod: PaymentMethod;
  customerNote?: string;
}

/** A random key per checkout attempt. Reuse the same key when retrying the same order. */
export const newIdempotencyKey = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export const ordersApi = {
  place: (body: PlaceOrderBody, idempotencyKey: string) =>
    api
      .post<Order>('/orders', body, { headers: { 'Idempotency-Key': idempotencyKey } })
      .then((r) => r.data),

  list: (params: { scope: 'active' | 'past'; page?: number; limit?: number }) =>
    api.get<Order[]>('/orders', params),

  get: (id: string) => api.get<Order>(`/orders/${id}`).then((r) => r.data),

  cancel: (id: string, reason?: string) =>
    api.post<Order>(`/orders/${id}/cancel`, { reason }).then((r) => r.data),

  submitPaymentReference: (id: string, body: { transactionRef: string; payerPhone: string }) =>
    api.post<Order>(`/orders/${id}/payment-reference`, body).then((r) => r.data),

  /** Sends a payment request to the wallet. The result arrives by polling the order. */
  pay: (id: string, body: { payerPhone: string }) =>
    api.post<Order>(`/orders/${id}/pay`, body).then((r) => r.data),

  rate: (id: string, rating: number) =>
    api.post<Order>(`/orders/${id}/rating`, { rating }).then((r) => r.data),
};
