// Customer order hooks (API_DOCUMENTATION §5) around ordersApi (Main Agent).
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi, type PlaceOrderBody } from '../../api/orders';
import { POLL, isFinalStatus } from '../../constants/orderStatus';
import type { Order } from '../../types/api';
import { customerKeys } from './keys';

const PAGE_SIZE = 20;
const PAYMENT_POLL = 3_000;

/**
 * My orders, Active or Past, paged. `poll` (ms) refetches while set — pass it only while the screen
 * is focused (Orders tab: POLL.customerOrders for Active).
 */
export function useMyOrders(scope: 'active' | 'past', { poll }: { poll?: number | false } = {}) {
  return useInfiniteQuery({
    queryKey: customerKeys.orderList(scope),
    queryFn: ({ pageParam }) => ordersApi.list({ scope, page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta && last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined,
    refetchInterval: poll || false,
    staleTime: 10_000,
  });
}

/**
 * One order. While `poll` is true and the order is not final it refetches every
 * POLL.customerTracking ms (C12 tracking).
 */
export function useOrder(id: string | undefined, { poll = false }: { poll?: boolean } = {}) {
  return useQuery({
    queryKey: customerKeys.order(id ?? ''),
    queryFn: () => ordersApi.get(id!),
    enabled: Boolean(id),
    staleTime: 5_000,
    refetchInterval: (query) => {
      // The customer is approving the payment on their phone: every screen shows the result.
      if (query.state.data?.paymentStatus === 'processing') return PAYMENT_POLL;
      if (!poll) return false;
      const status = query.state.data?.status;
      return status && isFinalStatus(status) ? false : POLL.customerTracking;
    },
  });
}

/** Puts a fresh order in the cache and marks the lists stale. */
function useStoreOrder() {
  const queryClient = useQueryClient();
  return (order: Order) => {
    queryClient.setQueryData(customerKeys.order(order.id), order);
    void queryClient.invalidateQueries({ queryKey: [...customerKeys.orders, 'list'] });
  };
}

export function usePlaceOrder() {
  const store = useStoreOrder();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: PlaceOrderBody; idempotencyKey: string }) =>
      ordersApi.place(body, idempotencyKey),
    onSuccess: store,
  });
}

export function useCancelOrder(id: string) {
  const store = useStoreOrder();
  return useMutation({
    mutationFn: (reason?: string) => ordersApi.cancel(id, reason),
    onSuccess: store,
  });
}

export function useSubmitPaymentReference(id: string) {
  const store = useStoreOrder();
  return useMutation({
    mutationFn: (body: { transactionRef: string; payerPhone: string }) =>
      ordersApi.submitPaymentReference(id, body),
    onSuccess: store,
  });
}

export function usePayInApp(id: string) {
  const store = useStoreOrder();
  return useMutation({
    mutationFn: (body: { payerPhone: string }) => ordersApi.pay(id, body),
    onSuccess: store,
  });
}

export function useRateOrder(id: string) {
  const store = useStoreOrder();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rating: number) => ordersApi.rate(id, rating),
    onSuccess: (order) => {
      store(order);
      // The restaurant's average changed too.
      void queryClient.invalidateQueries({ queryKey: customerKeys.catalog });
    },
  });
}
