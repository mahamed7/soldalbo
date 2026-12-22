/**
 * NotificationsScreen — the list behind the bell, for customers and admins.
 * Tapping one marks it read and opens its order.
 */
import { useState } from 'react';
import { router } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import type { AppNotification } from '../api/notifications';
import { useAuth } from '../hooks/useAuth';
import { useMarkNotificationsRead, useNotifications } from '../hooks/useNotifications';
import { colors, layout, radius, spacing, typography } from '../theme';
import { timeAgo } from '../utils/formatDate';
import { adminRoutes } from './admin/routes';
import { AppHeader, EmptyState, ErrorState, LoadingState, Screen, TextLink } from './ui';
import { Pressable } from './ui/Pressable';

export function NotificationsScreen() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const query = useNotifications();
  const markRead = useMarkNotificationsRead();
  const [refreshing, setRefreshing] = useState(false);
  const list = query.data?.notifications ?? [];
  const unread = query.data?.unread ?? 0;

  const openOne = (n: AppNotification) => {
    if (!n.read) markRead.mutate([n.id]);
    if (n.orderId) router.push(isAdmin ? adminRoutes.order(n.orderId) : `/(customer)/order/${n.orderId}`);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  };

  const header = (
    <AppHeader
      title="Notifications"
      variant={isAdmin ? 'admin' : 'default'}
      safeTop={isAdmin}
      right={
        unread > 0 ? (
          <TextLink
            label="Mark all read"
            inverse={isAdmin}
            onPress={() => markRead.mutate(undefined)}
            accessibilityLabel="Mark all notifications as read"
            testID="notifications-read-all"
          />
        ) : undefined
      }
    />
  );

  let body;
  if (query.isPending) body = <LoadingState />;
  else if (query.isError && list.length === 0)
    body = <ErrorState error={query.error} onRetry={() => void query.refetch()} retrying={query.isRefetching} />;
  else
    body = (
      <FlatList
        data={list}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="notifications-outline"
            title="No notifications yet"
            message={
              isAdmin
                ? 'New orders, cancellations and payments to check will appear here.'
                : 'Updates about your orders and payments will appear here.'
            }
            testID="notifications-empty"
          />
        }
        renderItem={({ item: n }) => (
          <Pressable
            onPress={() => openOne(n)}
            style={({ pressed }) => [styles.row, !n.read && styles.unread, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${n.read ? '' : 'Unread. '}${n.title}. ${n.body}. ${timeAgo(n.createdAt)}`}
            testID={`notification-${n.id}`}
          >
            <View style={[styles.dot, { backgroundColor: n.read ? 'transparent' : colors.primary }]} />
            <View style={styles.text}>
              <Text style={styles.title}>{n.title}</Text>
              <Text style={styles.body}>{n.body}</Text>
              <Text style={styles.time}>{timeAgo(n.createdAt)}</Text>
            </View>
          </Pressable>
        )}
      />
    );

  return (
    <Screen
      header={header}
      padded={false}
      keyboardAvoiding={false}
      edges={isAdmin ? ['bottom', 'left', 'right'] : undefined}
      statusBarStyle={isAdmin ? 'light' : undefined}
    >
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: layout.screenPadding, gap: spacing.sm, flexGrow: 1 },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  unread: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.8 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 7 },
  text: { flex: 1, gap: 2 },
  title: { ...typography.bodyMedium, color: colors.charcoal },
  body: { ...typography.body, color: colors.textSecondary },
  time: { ...typography.caption, color: colors.textMuted },
});
