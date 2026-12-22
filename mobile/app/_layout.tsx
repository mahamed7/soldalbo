import '../global.css';
import { useEffect } from 'react';
import { AppState, Platform, Text, TextInput } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import { AuthProvider, startSessionRestore } from '../src/store/AuthContext';
import { NotificationAlerts } from '../src/components/NotificationAlerts';
import { CartProvider } from '../src/store/CartContext';
import { ToastProvider } from '../src/components/ui/ToastProvider';
import { ApiConfigErrorScreen } from '../src/components/ApiConfigErrorScreen';
import { apiConfig } from '../src/config/api';
import { MAX_FONT_SCALE, colors } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
if (!apiConfig.error) startSessionRestore();

// Respect system font size up to 1.3x (UI_UX_GUIDE §3).
for (const C of [Text, TextInput] as unknown as { defaultProps?: object }[]) {
  C.defaultProps = { ...(C.defaultProps ?? {}), maxFontSizeMultiplier: MAX_FONT_SCALE };
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
    mutations: { retry: 0 },
  },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);

  // Refetch active queries when the app returns to the foreground on native devices.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
    });
    return () => sub.remove();
  }, []);

  if (!fontsLoaded && !fontError) return null;

  // Without a server address nothing can work, so say so instead of failing on every screen.
  if (apiConfig.error) return <ApiConfigErrorScreen message={apiConfig.error} />;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CartProvider>
            <StatusBar style="dark" />
            <ToastProvider>
              <NotificationAlerts />
              <Stack
                screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
              />
            </ToastProvider>
          </CartProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
