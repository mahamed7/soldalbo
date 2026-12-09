// C1 Welcome (UI_UX_GUIDE §7, design/screens/customer/01-C1-welcome.png). Styled with NativeWind.
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Button, Logo, TextLink } from '../../src/components/ui';
import { colors, spacing } from '../../src/theme';

const COPY = {
  headline: "Borama's favourite meals, ready when you are",
  body: 'Order from local restaurants for pickup or delivery. Pay with ZAAD, eDahab or cash.',
  login: 'Log in',
  register: 'Create account',
  adminPrompt: 'Restaurant admin?',
  adminLink: 'Sign in here',
};

/**
 * Warm gradient that fades into the charcoal panel. The design has a full-bleed food photo here;
 * when a licensed photo is added to assets/, render it with expo-image under this gradient.
 */
function Hero() {
  return (
    <View className="absolute left-0 right-0 top-0 h-[72%]" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="welcomeFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primarySoft} stopOpacity={1} />
            <Stop offset="0.45" stopColor={colors.primary} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.charcoal} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={colors.charcoal} />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#welcomeFade)" />
      </Svg>
      <View className="absolute inset-0 items-center justify-center pb-[30%]">
        <Ionicons name="restaurant-outline" size={96} color={colors.primary} style={{ opacity: 0.35 }} />
      </View>
    </View>
  );
}

export default function Welcome() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-ink">
      <StatusBar style="light" />
      <Hero />
      <ScrollView
        contentContainerClassName="grow justify-end px-6"
        // The safe-area insets are only known at run time, so they stay as a style.
        contentContainerStyle={{ paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg }}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View className="gap-4">
          <Logo onDark size={44} />
          <Text className="font-poppins-bold text-[28px] leading-9 text-white" accessibilityRole="header">
            {COPY.headline}
          </Text>
          <Text className="font-poppins text-[15px] leading-[22px] text-white/85">{COPY.body}</Text>

          <View className="mt-2 gap-3">
            <Button title={COPY.login} onPress={() => router.push('/login')} testID="welcome-login" />
            <Button
              title={COPY.register}
              variant="outline"
              inverse
              onPress={() => router.push('/register')}
              testID="welcome-register"
            />
          </View>

          <View className="mt-2 flex-row flex-wrap items-center justify-center gap-1">
            <Text className="font-poppins text-[15px] leading-[22px] text-white/85">{COPY.adminPrompt}</Text>
            <TextLink
              label={COPY.adminLink}
              inverse
              onPress={() => router.push('/admin-login')}
              accessibilityLabel="Restaurant admin? Sign in here"
              testID="welcome-admin"
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
