import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { LoadingScreen } from '../../src/components/LoadingScreen';
import { UnreachableScreen } from '../../src/components/UnreachableScreen';
import { colors } from '../../src/theme';

// Guard: customers only. Admins are sent to their own portal.
export default function CustomerLayout() {
  const { status, user } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  if (status === 'unreachable') return <UnreachableScreen />;
  if (status !== 'signedIn' || !user) return <Redirect href="/welcome" />;
  if (user.role !== 'customer') return <Redirect href="/dashboard" />;
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
