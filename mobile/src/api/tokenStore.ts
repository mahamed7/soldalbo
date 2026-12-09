import * as SecureStore from 'expo-secure-store';

// Tokens live in the device keystore (expo-secure-store), with an in-memory copy for requests.
const ACCESS = 'sodalbo.accessToken';
const REFRESH = 'sodalbo.refreshToken';

let accessToken: string | null = null;
let refreshToken: string | null = null;

export const tokenStore = {
  async load() {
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
    await Promise.all([
      SecureStore.setItemAsync(ACCESS, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH, tokens.refreshToken),
    ]);
  },
  async clear() {
    accessToken = null;
    refreshToken = null;
    await Promise.all([SecureStore.deleteItemAsync(ACCESS), SecureStore.deleteItemAsync(REFRESH)]);
  },
};
