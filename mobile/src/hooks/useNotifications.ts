// Notifications hooks. One query, shared by the bell, the list and the phone alerts.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi, type NotificationList } from '../api/notifications';
import { useAuth } from './useAuth';

export const notificationKeys = { all: ['notifications'] as const };

/** New orders and status changes show up within this time while the app is open. */
export const NOTIFICATION_POLL = 20_000;

export function useNotifications() {
  const { status } = useAuth();
  return useQuery({
    queryKey: notificationKeys.all,
    queryFn: notificationsApi.list,
    enabled: status === 'signedIn',
    refetchInterval: NOTIFICATION_POLL,
    staleTime: 10_000,
  });
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) => notificationsApi.markRead(ids),
    onMutate: (ids) => {
      // Show them as read at once.
      qc.setQueryData<NotificationList>(notificationKeys.all, (old) =>
        old
          ? {
              unread: ids ? Math.max(0, old.unread - ids.length) : 0,
              notifications: old.notifications.map((n) => (!ids || ids.includes(n.id) ? { ...n, read: true } : n)),
            }
          : old,
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}
