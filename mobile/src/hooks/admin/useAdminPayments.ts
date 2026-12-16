// Admin payments (wraps the Main Agent's api/adminPayments.ts). Payments are verified by hand:
// nothing here talks to ZAAD or eDahab.
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { adminPaymentsApi, type AdminPayment } from '../../api/adminPayments';
import { POLL } from '../../constants/orderStatus';
import type { PaymentMethod, PaymentStatus } from '../../constants/payment';
import { adminKeys, invalidateOrderData, nextPage } from './keys';
import { useFocusPolling } from './useFocusPolling';

const PAGE_SIZE = 20;

export interface PaymentListFilters {
  status?: PaymentStatus;
  method?: PaymentMethod;
}

export function useAdminPayments(filters: PaymentListFilters) {
  const refetchInterval = useFocusPolling(POLL.adminOrders);
  return useInfiniteQuery({
    queryKey: adminKeys.paymentList(filters),
    queryFn: ({ pageParam }) =>
      adminPaymentsApi.list({ ...filters, page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => nextPage(last.meta),
    placeholderData: keepPreviousData,
    refetchInterval,
  });
}

/** Number of references waiting for the admin (status submitted). */
export function usePaymentsToVerifyCount() {
  const refetchInterval = useFocusPolling(POLL.adminDashboard);
  return useQuery({
    queryKey: adminKeys.toVerifyCount(),
    queryFn: () => adminPaymentsApi.list({ status: 'submitted', limit: 1 }),
    select: (r) => r.meta?.total ?? r.data.length,
    refetchInterval,
  });
}

/** Polls like the order screens: the customer can send a new reference while this one is open. */
export function useAdminPayment(id: string) {
  const refetchInterval = useFocusPolling(POLL.adminOrders);
  return useQuery({
    queryKey: adminKeys.payment(id),
    queryFn: () => adminPaymentsApi.get(id),
    enabled: Boolean(id),
    staleTime: 5_000,
    refetchInterval,
  });
}

export function usePaymentActions(id: string) {
  const qc = useQueryClient();
  const onSuccess = (payment: AdminPayment) => {
    qc.setQueryData(adminKeys.payment(id), payment);
    void invalidateOrderData(qc);
  };
  const confirm = useMutation({
    mutationFn: (note?: string) => adminPaymentsApi.confirm(id, note),
    onSuccess,
  });
  const reject = useMutation({
    mutationFn: (reason: string) => adminPaymentsApi.reject(id, reason),
    onSuccess,
  });
  const markRefunded = useMutation({
    mutationFn: (note: string) => adminPaymentsApi.markRefunded(id, note),
    onSuccess,
  });
  return {
    confirm,
    reject,
    markRefunded,
    isBusy: confirm.isPending || reject.isPending || markRefunded.isPending,
  };
}
