/**
 * NotificationAlerts — shows new notifications as they arrive, and opens the order when one is
 * tapped. Mounted once in app/_layout.tsx; renders nothing.
 *
 * Phone (Expo Go or an installed app): a system notification, while the app is open or recently
 * in the background. Web: a toast with a View button. Notifications that were already there when
 * the app opened are not shown again: they are in the list behind the bell.
 *
 * Push notifications to a closed app need a development build and push keys; see
 * docs/NOTIFICATIONS.md.
 */
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useQueryClient } from '@tanstack/react-query';
import type { AppNotification } from '../api/notifications';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { adminRoutes } from './admin/routes';
import { useToast } from './ui';

const native = Platform.OS !== 'web';
const CHANNEL = 'orders';

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function askPermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Orders and payments',
      importance: AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (!current.granted && current.canAskAgain) await Notifications.requestPermissionsAsync();
}

export function NotificationAlerts() {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const { data } = useNotifications();
  const seen = useRef<Set<string> | null>(null);
  const userId = user?.id;
  const isAdmin = user?.role === 'admin';

  const open = useCallback(
    (orderId?: string) => {
      if (orderId) router.push(isAdmin ? adminRoutes.order(orderId) : `/(customer)/order/${orderId}`);
      else router.push(isAdmin ? '/(admin)/notifications' : '/(customer)/notifications');
    },
    [isAdmin],
  );

  // A new login starts fresh, and is asked once for permission to show notifications.
  useEffect(() => {
    seen.current = null;
    if (native && userId) askPermission().catch(() => {});
  }, [userId]);

  useEffect(() => {
    if (!data) return;
    if (!seen.current) {
      seen.current = new Set(data.notifications.map((n) => n.id));
      return;
    }
    const known = seen.current;
    const fresh = data.notifications.filter((n) => !n.read && !known.has(n.id));
    data.notifications.forEach((n) => known.add(n.id));
    if (fresh.length === 0) return;

    // Screens that show these orders update now instead of at their next check.
    void qc.invalidateQueries({ queryKey: isAdmin ? ['admin'] : ['orders'] });

    const show = (n: AppNotification) => {
      if (native) {
        void Notifications.scheduleNotificationAsync({
          content: { title: n.title, body: n.body, data: { orderId: n.orderId } },
          trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
        }).catch(() => {});
      } else {
        toast.show({
          message: `${n.title}: ${n.body}`,
          duration: 6000,
          action: { label: 'View', onPress: () => open(n.orderId) },
        });
      }
    };
    // Oldest first; a burst of many is summed up instead of flooding the screen.
    if (fresh.length > 3) {
      show({ ...fresh[0], title: `${fresh.length} new notifications`, body: 'Tap the bell to see them.', orderId: undefined });
    } else {
      [...fresh].reverse().forEach(show);
    }
  }, [data, isAdmin, open, qc, toast]);

  // Tapping a phone notification opens its order.
  useEffect(() => {
    if (!native) return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const orderId = response.notification.request.content.data?.orderId;
      open(typeof orderId === 'string' ? orderId : undefined);
    });
    return () => sub.remove();
  }, [open]);

  return null;
}
