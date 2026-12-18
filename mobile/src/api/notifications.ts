// In-app notifications: order and payment updates for the signed-in user.
// A customer gets their own; an admin gets their restaurant's.
import { api } from './client';

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  orderId?: string;
  orderNumber?: string;
  paymentId?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationList {
  notifications: AppNotification[];
  unread: number;
}

export const notificationsApi = {
  list: () => api.get<NotificationList>('/notifications', { limit: 30 }).then((r) => r.data),

  /** No ids: marks all of them read. */
  markRead: (ids?: string[]) =>
    api.post<{ unread: number }>('/notifications/read', ids ? { ids } : {}).then((r) => r.data),
};
