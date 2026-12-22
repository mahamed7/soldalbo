import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { LoadingScreen } from '../../src/components/LoadingScreen';
import { UnreachableScreen } from '../../src/components/UnreachableScreen';
import { colors } from '../../src/theme';

// Guard: restaurant admins only. Customers are sent to their own portal.
export default function AdminLayout() {
  const { status, user } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  if (status === 'unreachable') return <UnreachableScreen />;
  if (status !== 'signedIn' || !user) return <Redirect href="/admin-login" />;
  if (user.role !== 'admin') return <Redirect href="/explore" />;
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
