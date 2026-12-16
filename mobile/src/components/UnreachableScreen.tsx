// Shown at app start when a saved session exists but the server could not be reached.
// The session is kept: "Try again" continues where the person left off.
import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../theme';
import { Button, ErrorState } from './ui';

export function UnreachableScreen() {
  const { restoreError, retryRestore, logout } = useAuth();
  const [busy, setBusy] = useState<'retry' | 'logout' | null>(null);

  const run = (kind: 'retry' | 'logout', action: () => Promise<void>) => async () => {
    setBusy(kind);
    try {
      await action();
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
      <ErrorState
        title="Can't reach SoDalbo"
        error={restoreError}
        onRetry={run('retry', retryRestore)}
        retrying={busy === 'retry'}
        testID="session-unreachable"
      />
      <Button
        title="Log out"
        variant="ghost"
        fullWidth={false}
        onPress={run('logout', logout)}
        loading={busy === 'logout'}
        disabled={busy === 'retry'}
        style={{ alignSelf: 'center' }}
        testID="session-unreachable-logout"
      />
    </View>
  );
}
