import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS = 'sodalbo.accessToken';
const REFRESH = 'sodalbo.refreshToken';

// expo-secure-store is native-only. Web tokens stay in memory for the current page session
// instead of being copied to localStorage/sessionStorage, where scripts could read them.
export function createTokenStore(platform: typeof Platform.OS) {
  let accessToken: string | null = null;
  let refreshToken: string | null = null;
  const isWeb = platform === 'web';

  return {
    async load() {
      if (isWeb) return { accessToken, refreshToken };
      [accessToken, refreshToken] = await Promise.all([
        SecureStore.getItemAsync(ACCESS),
        SecureStore.getItemAsync(REFRESH),
      ]);
      return { accessToken, refreshToken };
    },
    getAccess: () => accessToken,
    getRefresh: () => refreshToken,
    async set(tokens: { accessToken: string; refreshToken: string }) {
      accessToken = tokens.accessToken;
      refreshToken = tokens.refreshToken;
      if (isWeb) return;
      await Promise.all([
        SecureStore.setItemAsync(ACCESS, tokens.accessToken),
        SecureStore.setItemAsync(REFRESH, tokens.refreshToken),
      ]);
    },
    async clear() {
      accessToken = null;
      refreshToken = null;
      if (isWeb) return;
      await Promise.all([SecureStore.deleteItemAsync(ACCESS), SecureStore.deleteItemAsync(REFRESH)]);
    },
  };
}

export const tokenStore = createTokenStore(Platform.OS);
