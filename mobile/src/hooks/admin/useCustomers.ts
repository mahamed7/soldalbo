// Customers who ordered at this restaurant (API_DOCUMENTATION §6.7).
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';
import { adminKeys, nextPage } from './keys';

const PAGE_SIZE = 20;

export function useCustomers(search: string) {
  return useInfiniteQuery({
    queryKey: adminKeys.customerList(search),
    queryFn: ({ pageParam }) =>
      adminApi.listCustomers({ search: search || undefined, page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => nextPage(last.meta),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(id: string) {
  return useQuery({
    queryKey: adminKeys.customer(id),
    queryFn: () => adminApi.getCustomer(id),
    enabled: Boolean(id),
  });
}
