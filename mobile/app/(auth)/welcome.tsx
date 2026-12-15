// C1 Welcome (UI_UX_GUIDE §7, design/screens/customer/01-C1-welcome.png). Styled with NativeWind.
import type { ComponentProps } from 'react';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Logo, TextLink } from '../../src/components/ui';
import { colors, spacing } from '../../src/theme';

const COPY = {
  headline: "Borama's favourite meals, ready when you\u00a0are",
  body: 'Order from local restaurants for pickup or delivery. Pay with ZAAD, eDahab or cash.',
  login: 'Log in',
  register: 'Create account',
  adminPrompt: 'Restaurant admin?',
  adminLink: 'Sign in here',
};

type FoodIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];
const DISHES: { icon: FoodIcon; tile: string; color: string; size: 'side' | 'middle' }[] = [
  { icon: 'noodles', tile: 'bg-warning-soft', color: colors.warningText, size: 'side' },
  { icon: 'rice', tile: 'bg-surface', color: colors.primaryText, size: 'middle' },
  { icon: 'cup', tile: 'bg-success-soft', color: colors.successText, size: 'side' },
];

/** Brand panel with dish tiles. Swap the tiles for a licensed food photo when there is one. */
function Hero({ height, top }: { height: number; top: number }) {
  return (
    <View
      className="overflow-hidden rounded-b-xl bg-primary"
      style={{ height: height + top, paddingTop: top }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
      <View className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-white/10" />
      <View className="flex-1 flex-row items-center justify-center gap-4">
        {DISHES.map((d) => (
          <View
            key={d.icon}
            className={`items-center justify-center rounded-xl ${d.tile} ${
              d.size === 'middle' ? 'h-28 w-28' : 'h-20 w-20'
            }`}
          >
            <MaterialCommunityIcons name={d.icon} size={d.size === 'middle' ? 60 : 40} color={d.color} />
          </View>
        ))}
      </View>
    </View>
  );
}

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <ScrollView
        contentContainerClassName="grow"
        // The safe-area insets are only known at run time, so they stay as a style.
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Hero height={Math.round(height * (height < 700 ? 0.22 : 0.34))} top={insets.top} />
        <View className="grow justify-center gap-4 px-6 pt-6">
          <Logo size={44} />
          <Text className={`font-poppins-bold text-ink ${height < 700 ? 'text-2xl leading-8' : 'text-[28px] leading-9'}`} accessibilityRole="header">
            {COPY.headline}
          </Text>
          <Text className="font-poppins text-[15px] leading-[22px] text-ink-secondary">{COPY.body}</Text>

          <View className="mt-2 gap-3">
            <Button title={COPY.login} onPress={() => router.push('/login')} testID="welcome-login" />
            <Button
              title={COPY.register}
              variant="outline"
              onPress={() => router.push('/register')}
              testID="welcome-register"
            />
          </View>

          <View className="mt-2 flex-row flex-wrap items-center justify-center gap-1">
            <Text className="font-poppins text-[15px] leading-[22px] text-ink-secondary">{COPY.adminPrompt}</Text>
            <TextLink
              label={COPY.adminLink}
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
