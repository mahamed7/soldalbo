import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth';
import { AppError, setSessionExpiredHandler } from '../api/client';
import { tokenStore } from '../api/tokenStore';
import type { AuthResult, RestaurantSummary, User } from '../types/api';

type Status = 'loading' | 'signedOut' | 'signedIn';

export interface AuthContextValue {
  status: Status;
  user: User | null;
  restaurant: RestaurantSummary | null;
  login: (identifier: string, password: string) => Promise<User>;
  adminLogin: (identifier: string, password: string) => Promise<User>;
  register: (body: { name: string; phone: string; email?: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantSummary | null>(null);

  const signOutLocally = useCallback(async () => {
    await tokenStore.clear();
    queryClient.clear();
    setUser(null);
    setRestaurant(null);
    setStatus('signedOut');
  }, [queryClient]);

  const refreshMe = useCallback(async () => {
    const me = await authApi.me();
    setUser(me.user);
    setRestaurant(me.restaurant ?? null);
    setStatus('signedIn');
  }, []);

  // Restore the session on app start.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      void signOutLocally();
    });
    (async () => {
      const { refreshToken } = await tokenStore.load();
      if (!refreshToken) return setStatus('signedOut');
      try {
        await refreshMe();
      } catch (err) {
        // Offline: show Welcome but keep the stored tokens, so the next start can restore the session.
        if (err instanceof AppError && err.status === 0) return setStatus('signedOut');
        await signOutLocally();
      }
    })();
  }, [refreshMe, signOutLocally]);

  const accept = useCallback(async (result: AuthResult) => {
    await tokenStore.set(result);
    setUser(result.user);
    setRestaurant(result.restaurant ?? null);
    setStatus('signedIn');
    return result.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      restaurant,
      login: async (identifier, password) => accept(await authApi.login({ identifier, password })),
      adminLogin: async (identifier, password) =>
        accept(await authApi.adminLogin({ identifier, password })),
      register: async (body) => accept(await authApi.register(body)),
      logout: async () => {
        const refreshToken = tokenStore.getRefresh();
        try {
          if (refreshToken) await authApi.logout(refreshToken);
        } catch {
          // Logging out locally still works when the server cannot be reached.
        }
        await signOutLocally();
      },
      refreshMe,
    }),
    [status, user, restaurant, accept, signOutLocally, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
