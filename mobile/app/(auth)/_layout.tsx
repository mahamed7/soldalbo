import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { LoadingScreen } from '../../src/components/LoadingScreen';
import { UnreachableScreen } from '../../src/components/UnreachableScreen';
import { colors } from '../../src/theme';

// Signed-in people never see the auth screens.
export default function AuthLayout() {
  const { status, user } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  if (status === 'unreachable') return <UnreachableScreen />;
  if (status === 'signedIn' && user) {
    return <Redirect href={user.role === 'admin' ? '/dashboard' : '/explore'} />;
  }
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
