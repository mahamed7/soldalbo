import { describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { useChangePassword } from '../useProfile';

const mockSet = jest.fn<(t: { accessToken: string; refreshToken: string }) => Promise<void>>();
jest.mock('../../../api/tokenStore', () => ({ tokenStore: { set: (t: never) => mockSet(t) } }));
jest.mock('../../../api/profile', () => ({
  profileApi: {
    changePassword: async () => ({ accessToken: 'new-access', refreshToken: 'new-refresh' }),
  },
}));
jest.mock('../../useAuth', () => ({ useAuth: () => ({ updateUser: jest.fn() }) }));

describe('useChangePassword', () => {
  it('keeps this device logged in with the tokens issued after the change', async () => {
    const client = new QueryClient({
      // No clean-up timer, so the test run can end.
      defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useChangePassword(), { wrapper });
    await act(() => result.current.mutateAsync({ currentPassword: 'Old12345', newPassword: 'New12345' }));
    expect(mockSet).toHaveBeenCalledWith({ accessToken: 'new-access', refreshToken: 'new-refresh' });
  });
});
