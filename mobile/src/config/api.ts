// The one place that decides which server the app talks to.
//
// 1. EXPO_PUBLIC_API_URL, when set, always wins. Production builds must set it to an https address.
// 2. In development it can stay empty: the API is expected on the computer that runs Expo, so a
//    phone on the same Wi-Fi finds it without typing an IP address.
//
// EXPO_PUBLIC_ values are readable by anyone who has the app. Never put a secret in one.
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const DEV_API_PORT = 4000;

export interface ApiConfigInput {
  envUrl?: string;
  isDev: boolean;
  /** "192.168.1.20:8081" while running from Expo. */
  expoHost?: string;
  platform: string;
}

export type ApiConfig = { origin: string; error?: undefined } | { origin: ''; error: string };

const LOCAL_HOST = /^(localhost|127(\.\d+){3}|0\.0\.0\.0|10\.0\.2\.2|\[::1\])$/i;

export function resolveApiConfig({ envUrl, isDev, expoHost, platform }: ApiConfigInput): ApiConfig {
  const configured = envUrl?.trim();

  if (configured) {
    const match = /^(https?):\/\/(\[[^\]]+\]|[^/:?#]+)(:\d+)?(\/.*)?$/i.exec(configured);
    if (!match) {
      return { origin: '', error: 'EXPO_PUBLIC_API_URL must look like https://api.example.com' };
    }
    const [, protocol, host, port = ''] = match;
    if (!isDev && LOCAL_HOST.test(host)) {
      return { origin: '', error: 'EXPO_PUBLIC_API_URL points to this device, not to the server.' };
    }
    if (!isDev && protocol.toLowerCase() !== 'https') {
      return { origin: '', error: 'EXPO_PUBLIC_API_URL must use https in a release build.' };
    }
    // Any path is dropped: the client adds /api/v1 itself.
    return { origin: `${protocol.toLowerCase()}://${host}${port}` };
  }

  if (!isDev) {
    return { origin: '', error: 'EXPO_PUBLIC_API_URL was not set when this build was made.' };
  }

  let host = expoHost?.split(':')[0] || 'localhost';
  // Inside the Android emulator, localhost is the emulator itself; 10.0.2.2 is the computer.
  if (platform === 'android' && LOCAL_HOST.test(host)) host = '10.0.2.2';
  return { origin: `http://${host}:${DEV_API_PORT}` };
}

export const apiConfig = resolveApiConfig({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  isDev: __DEV__,
  // In a browser the page itself comes from that computer, so its address is the right one.
  expoHost: Platform.OS === 'web' ? globalThis.location?.hostname : Constants.expoConfig?.hostUri,
  platform: Platform.OS,
});
