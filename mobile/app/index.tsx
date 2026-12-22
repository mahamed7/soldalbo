import { Redirect } from 'expo-router';
import { useAuth } from '../src/hooks/useAuth';
import { LoadingScreen } from '../src/components/LoadingScreen';
import { UnreachableScreen } from '../src/components/UnreachableScreen';

// Entry: send each person to their own portal.
export default function Index() {
  const { status, user } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  if (status === 'unreachable') return <UnreachableScreen />;
  if (status === 'signedOut' || !user) return <Redirect href="/welcome" />;
  return <Redirect href={user.role === 'admin' ? '/dashboard' : '/explore'} />;
}
