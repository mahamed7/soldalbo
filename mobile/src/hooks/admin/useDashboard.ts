import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';
import { POLL } from '../../constants/orderStatus';
import { adminKeys } from './keys';
import { useFocusPolling } from './useFocusPolling';

/** A2 Dashboard data; polls every POLL.adminDashboard while focused. */
export function useDashboard() {
  const refetchInterval = useFocusPolling(POLL.adminDashboard);
  return useQuery({
    queryKey: adminKeys.dashboard(),
    queryFn: () => adminApi.dashboard(7),
    refetchInterval,
  });
}
