// Admin orders (wraps the Main Agent's api/adminOrders.ts). Lists and details poll every
// POLL.adminOrders while the screen is focused.
import { useEffect, useRef } from 'react';
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { adminOrdersApi, type AdminStatusChange } from '../../api/adminOrders';
import { POLL } from '../../constants/orderStatus';
import type { Order } from '../../types/api';
import { adminKeys, invalidateOrderData, nextPage, type OrderFilters } from './keys';
import { useFocusPolling } from './useFocusPolling';

const PAGE_SIZE = 20;

export function useAdminOrders(filters: OrderFilters) {
  const refetchInterval = useFocusPolling(POLL.adminOrders);
  return useInfiniteQuery({
    queryKey: adminKeys.orderList(filters),
    queryFn: ({ pageParam }) =>
      adminOrdersApi.list({ ...filters, page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => nextPage(last.meta),
    placeholderData: keepPreviousData,
    refetchInterval,
  });
}

/** Pending orders count for the tab badge and the dashboard (counts cover every order). */
export function usePendingOrdersCount() {
  const qc = useQueryClient();
  const refetchInterval = useFocusPolling(POLL.adminOrders);
  const query = useQuery({
    queryKey: adminKeys.pendingCount(),
    queryFn: () => adminOrdersApi.list({ status: 'pending', limit: 1 }),
    select: (d) => d.counts.pending,
    refetchInterval,
  });
  const prev = useRef<number | undefined>(undefined);
  useEffect(() => {
    const count = query.data;
    if (count === undefined) return;
    if (prev.current !== undefined && count > prev.current) {
      void invalidateOrderData(qc);
    }
    prev.current = count;
  }, [query.data, qc]);
  return query;
}

export function useAdminOrder(id: string) {
  const refetchInterval = useFocusPolling(POLL.adminOrders);
  return useQuery({
    queryKey: adminKeys.order(id),
    queryFn: () => adminOrdersApi.get(id),
    enabled: Boolean(id),
    refetchInterval,
  });
}

/** accept / reject / status change. Each returns the updated order and refreshes the lists. */
export function useOrderActions(id: string) {
  const qc = useQueryClient();
  const onSuccess = (order: Order) => {
    qc.setQueryData(adminKeys.order(id), order);
    void invalidateOrderData(qc);
  };

  const accept = useMutation({
    mutationFn: (minutes?: number) => adminOrdersApi.accept(id, minutes),
    onSuccess,
  });
  const reject = useMutation({
    mutationFn: (reason: string) => adminOrdersApi.reject(id, reason),
    onSuccess,
  });
  const updateStatus = useMutation({
    mutationFn: (body: {
      status: AdminStatusChange;
      reason?: string;
      note?: string;
      confirmCashReceived?: boolean;
    }) => adminOrdersApi.updateStatus(id, body),
    onSuccess,
  });

  return {
    accept,
    reject,
    updateStatus,
    isBusy: accept.isPending || reject.isPending || updateStatus.isPending,
  };
}

/** Accept / reject straight from a list card (Orders tab, Dashboard). */
export function useQuickOrderActions() {
  const qc = useQueryClient();
  const onSuccess = (order: Order) => {
    qc.setQueryData(adminKeys.order(order.id), order);
    void invalidateOrderData(qc);
  };
  const accept = useMutation({
    mutationFn: ({ id, minutes }: { id: string; minutes?: number }) =>
      adminOrdersApi.accept(id, minutes),
    onSuccess,
  });
  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => adminOrdersApi.reject(id, reason),
    onSuccess,
  });
  return { accept, reject };
}
