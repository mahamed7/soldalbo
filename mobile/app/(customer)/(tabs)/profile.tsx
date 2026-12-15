// C14 Profile (UI_UX_GUIDE §7): avatar initials, name, phone, email; Edit profile, Saved addresses,
// Order history, Change password, Help (static) and Log out (ConfirmDialog).
import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import {
  Avatar,
  Card,
  ConfirmDialog,
  Divider,
  ListItem,
  Screen,
  useToast,
} from '../../../src/components/ui';
import { pluralize } from '../../../src/components/customer';
import { useAddresses } from '../../../src/hooks/customer/useProfile';
import { useAuth } from '../../../src/hooks/useAuth';
import { colors, layout, spacing, typography } from '../../../src/theme';
import { formatPhone } from '../../../src/utils/phone';

export default function Profile() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const addresses = useAddresses();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const saved = addresses.data ?? user?.addresses ?? [];
  const defaultAddress = saved.find((a) => a.isDefault) ?? saved[0];
  const addressSubtitle = saved.length
    ? `${pluralize(saved.length, 'address', 'addresses')}${defaultAddress ? ` · ${defaultAddress.label}, ${defaultAddress.district}` : ''}`
    : 'Add a delivery address';

  const onLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      setLoggingOut(false);
      setConfirmLogout(false);
      toast.error('Could not log out. Please try again.');
    }
  };

  return (
    <Screen scroll edges={['top', 'left', 'right']} contentContainerStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">
        Profile
      </Text>

      <Card style={styles.userCard} testID="profile-user">
        <Avatar name={user?.name} size={64} />
        <View style={styles.userText}>
          <Text style={styles.name} numberOfLines={2}>
            {user?.name}
          </Text>
          {user?.phone ? <Text style={styles.meta}>{formatPhone(user.phone)}</Text> : null}
          {user?.email ? (
            <Text style={styles.meta} numberOfLines={1}>
              {user.email}
            </Text>
          ) : null}
        </View>
      </Card>

      <Card padding={spacing.xs}>
        <ListItem
          icon="person-outline"
          title="Edit profile"
          subtitle="Name, phone and email"
          onPress={() => router.push('/(customer)/profile/edit')}
          testID="profile-edit"
        />
        <Divider inset={64} />
        <ListItem
          icon="location-outline"
          title="Saved addresses"
          subtitle={addressSubtitle}
          onPress={() => router.push('/(customer)/profile/addresses')}
          testID="profile-addresses"
        />
        <Divider inset={64} />
        <ListItem
          icon="receipt-outline"
          title="Order history"
          onPress={() => router.navigate('/(customer)/(tabs)/orders')}
          testID="profile-orders"
        />
        <Divider inset={64} />
        <ListItem
          icon="lock-closed-outline"
          title="Change password"
          onPress={() => router.push('/(customer)/profile/password')}
          testID="profile-password"
        />
      </Card>

      <Card padding={spacing.xs}>
        <ListItem
          icon="help-circle-outline"
          title="Help with an order"
          subtitle="Open your order and call the restaurant"
          onPress={() => router.navigate('/(customer)/(tabs)/orders')}
          testID="profile-help"
        />
      </Card>

      <Card padding={spacing.xs}>
        <ListItem
          icon="log-out-outline"
          title="Log out"
          destructive
          showChevron={false}
          onPress={() => setConfirmLogout(true)}
          testID="profile-logout"
        />
      </Card>

      <ConfirmDialog
        visible={confirmLogout}
        title="Log out?"
        message="Your cart stays on this phone for next time."
        confirmLabel="Log out"
        tone="danger"
        loading={loggingOut}
        onConfirm={() => void onLogout()}
        onCancel={() => setConfirmLogout(false)}
        testID="logout-dialog"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: layout.cardGap + spacing.xxs },
  title: { ...typography.h1, color: colors.charcoal, marginBottom: spacing.xxs },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  userText: { flex: 1, gap: 2 },
  name: { ...typography.h2, color: colors.charcoal },
  meta: { ...typography.caption, color: colors.textSecondary },
});
