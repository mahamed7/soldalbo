/**
 * NotificationBell — bell icon with the number of unread notifications. Opens the list.
 *
 * | Prop     | Type       | Default        | Notes |
 * |----------|------------|----------------|-------|
 * | onPress  | () => void | —              | |
 * | color    | string     | colors.charcoal| White on the admin header. |
 * | testID   | string     | 'notification-bell' | |
 */
import { StyleSheet, Text, View } from 'react-native';
import { useNotifications } from '../hooks/useNotifications';
import { colors, fonts } from '../theme';
import { IconButton } from './ui';

export function NotificationBell({
  onPress,
  color = colors.charcoal,
  testID = 'notification-bell',
}: {
  onPress: () => void;
  color?: string;
  testID?: string;
}) {
  const unread = useNotifications().data?.unread ?? 0;
  const label = unread > 0 ? `Notifications, ${unread} unread` : 'Notifications';
  return (
    <View>
      <IconButton icon="notifications-outline" onPress={onPress} accessibilityLabel={label} color={color} testID={testID} />
      {unread > 0 ? (
        <View style={styles.badge} pointerEvents="none" testID={`${testID}-count`}>
          <Text style={styles.count}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { color: colors.white, fontSize: 11, fontFamily: fonts.semibold },
});
