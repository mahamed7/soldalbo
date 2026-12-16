import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth';
import { AppError, setSessionExpiredHandler } from '../api/client';
import { tokenStore } from '../api/tokenStore';
import type { AuthResult, Restaurant, RestaurantSummary, User } from '../types/api';

/** 'unreachable': a saved session exists, but the server could not be asked about it. */
type Status = 'loading' | 'signedOut' | 'signedIn' | 'unreachable';

export interface AuthContextValue {
  status: Status;
  user: User | null;
  restaurant: RestaurantSummary | null;
  /** Why the saved session could not be checked (status 'unreachable'). */
  restoreError: Error | null;
  /** Checks the saved session again. */
  retryRestore: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<User>;
  adminLogin: (identifier: string, password: string) => Promise<User>;
  register: (body: { name: string; phone: string; email?: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  updateUser: (user: User) => void;
  updateRestaurant: (restaurant: Restaurant) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantSummary | null>(null);
  const [restoreError, setRestoreError] = useState<Error | null>(null);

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

  const updateUser = useCallback((next: User) => {
    // A save that finishes after logout must not restore the old user.
    setUser((current) => (current ? next : current));
  }, []);

  const updateRestaurant = useCallback((next: Restaurant) => {
    const summary: RestaurantSummary = {
      id: next.id,
      name: next.name,
      slug: next.slug,
      coverImageUrl: next.coverImageUrl,
      logoUrl: next.logoUrl,
      cuisines: next.cuisines,
      rating: next.rating,
      avgPrepMinutes: next.avgPrepMinutes,
      pickupEnabled: next.pickupEnabled,
      deliveryEnabled: next.deliveryEnabled,
      deliveryFeeCents: next.deliveryFeeCents,
      isOpenNow: next.isOpenNow,
      isFeatured: next.isFeatured,
      address: { city: next.address.city, district: next.address.district },
    };
    setRestaurant((current) => (current ? summary : current));
  }, []);

  const restore = useCallback(async () => {
    const { refreshToken } = await tokenStore.load();
    if (!refreshToken) return setStatus('signedOut');
    try {
      await refreshMe();
      setRestoreError(null);
    } catch (err) {
      // Only the server saying "no" ends a session. Offline or a server error keeps it.
      if (err instanceof AppError && err.status === 401) return signOutLocally();
      setRestoreError(err instanceof Error ? err : new Error('Something went wrong. Please try again.'));
      setStatus('unreachable');
    }
  }, [refreshMe, signOutLocally]);

  // Restore the session on app start.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      void signOutLocally();
    });
    // Unreadable secure storage must not leave the app on the loading screen.
    (async () => {
      try {
        await restore();
      } catch {
        setStatus('signedOut');
      }
    })();
  }, [restore, signOutLocally]);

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
      restoreError,
      retryRestore: restore,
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
      updateUser,
      updateRestaurant,
    }),
    [status, user, restaurant, restoreError, restore, accept, signOutLocally, refreshMe, updateUser, updateRestaurant],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
