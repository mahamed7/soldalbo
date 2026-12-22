// The dashboard refreshes when the admin comes back to it. It must not refresh in a loop: that used
// up the server's request limit, and then no orders loaded.
import { describe, expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Dashboard from '../../../../app/(admin)/(tabs)/dashboard';
import { ToastProvider } from '../../../components/ui';
import { adminApi } from '../../../api/admin';

jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn() },
    useIsFocused: () => true,
    useFocusEffect: (effect: () => void) => React.useEffect(effect, [effect]),
  };
});
jest.mock('../../../hooks/useAuth', () => ({ useAuth: () => ({ status: 'signedIn', user: { name: 'Test' } }) }));
jest.mock('../../../components/NotificationBell', () => ({ NotificationBell: () => null }));
jest.mock('../../../api/adminPayments', () => ({
  adminPaymentsApi: { list: jest.fn(async () => ({ data: [], meta: { total: 0 } })) },
}));
jest.mock('../../../api/admin', () => ({
  adminApi: {
    dashboard: jest.fn(async () => {
      throw new Error('offline');
    }),
    restaurant: jest.fn(async () => {
      throw new Error('offline');
    }),
    getRestaurant: jest.fn(async () => {
      throw new Error('offline');
    }),
  },
}));

describe('dashboard', () => {
  it('asks the server once when it opens, not in a loop', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    await render(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <QueryClientProvider client={client}>
          <ToastProvider>
            <Dashboard />
          </ToastProvider>
        </QueryClientProvider>
      </SafeAreaProvider>,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    });
    expect((adminApi.dashboard as jest.Mock).mock.calls.length).toBe(1);
    client.clear();
  });
});
