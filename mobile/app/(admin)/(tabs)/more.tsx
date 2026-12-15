// More hub (UI_UX_GUIDE §8): Payments, Restaurant settings, Customers, Profile, Log out.
import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { adminRoutes } from '../../../src/components/admin';
import {
  AppHeader,
  Avatar,
  Badge,
  Card,
  ConfirmDialog,
  Divider,
  ListItem,
  Screen,
} from '../../../src/components/ui';
import { usePaymentsToVerifyCount } from '../../../src/hooks/admin';
import { useAuth } from '../../../src/hooks/useAuth';
import { colors, layout, spacing, typography } from '../../../src/theme';
import { formatPhone } from '../../../src/utils/phone';

export default function MoreScreen() {
  const { user, restaurant, logout } = useAuth();
  const toVerify = usePaymentsToVerifyCount();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const onLogout = async () => {
    setLoggingOut(true);
    // AuthContext clears the session; the (admin) guard then shows the admin login.
    await logout();
  };

  const pendingPayments = toVerify.data ?? 0;

  return (
    <Screen
      scroll
      edges={['left', 'right']}
      header={<AppHeader variant="admin" safeTop showBack={false} title="More" />}
      statusBarStyle="light"
      keyboardAvoiding={false}
      contentContainerStyle={styles.content}
      testID="admin-more"
    >
      <Card style={styles.profile} onPress={() => router.push(adminRoutes.profile)} accessibilityLabel="Open your profile">
        <Avatar name={user?.name} size={52} tone="primary" />
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>
            {user?.name}
          </Text>
          <Text style={styles.caption} numberOfLines={1}>
            {user?.phone ? formatPhone(user.phone) : ''}
          </Text>
          <Text style={styles.caption} numberOfLines={1}>
            Admin · {restaurant?.name}
          </Text>
        </View>
      </Card>

      <Card padding={0}>
        <View style={styles.list}>
        <ListItem
          icon="wallet-outline"
          title="Payments"
          subtitle="Verify ZAAD and eDahab references"
          onPress={() => router.push(adminRoutes.payments)}
          right={
            pendingPayments > 0 ? (
              <Badge label={`${pendingPayments} to verify`} color="warningText" soft="warningSoft" />
            ) : undefined
          }
          testID="more-payments"
        />
        <Divider />
        <ListItem
          icon="storefront-outline"
          title="Restaurant settings"
          subtitle="Profile, hours, fulfilment, payment methods"
          onPress={() => router.push(adminRoutes.restaurant)}
          testID="more-restaurant"
        />
        <Divider />
        <ListItem
          icon="people-outline"
          title="Customers"
          subtitle="People who ordered from you"
          onPress={() => router.push(adminRoutes.customers)}
          testID="more-customers"
        />
        <Divider />
        <ListItem
          icon="person-outline"
          title="Profile"
          subtitle="Name, phone, email, password"
          onPress={() => router.push(adminRoutes.profile)}
          testID="more-profile"
        />
        </View>
      </Card>

      <Card padding={0}>
        <View style={styles.list}>
        <ListItem
          icon="log-out-outline"
          title="Log out"
          destructive
          showChevron={false}
          onPress={() => setConfirmLogout(true)}
          testID="more-logout"
        />
        </View>
      </Card>

      <ConfirmDialog
        visible={confirmLogout}
        title="Log out?"
        message="You will stop seeing new orders on this phone until you sign in again."
        confirmLabel="Log out"
        tone="danger"
        loading={loggingOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={onLogout}
        testID="logout-dialog"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: layout.sectionGap },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { ...typography.h3, color: colors.charcoal },
  caption: { ...typography.caption, color: colors.textSecondary },
  list: { paddingHorizontal: spacing.md },
});
