// C1 Welcome (UI_UX_GUIDE §7, design/screens/customer/01-C1-welcome.png). Styled with NativeWind.
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Logo, TextLink } from '../../src/components/ui';
import { spacing } from '../../src/theme';

const COPY = {
  headline: "Borama's favourite meals, ready when you are",
  body: 'Order from local restaurants for pickup or delivery. Pay with ZAAD, eDahab or cash.',
  login: 'Log in',
  register: 'Create account',
  adminPrompt: 'Restaurant admin?',
  adminLink: 'Sign in here',
};

export default function Welcome() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="dark" />
      <ScrollView
        contentContainerClassName="grow justify-center px-6"
        // The safe-area insets are only known at run time, so they stay as a style.
        contentContainerStyle={{ paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View className="gap-4">
          <Logo size={52} />
          <Text className="font-poppins-bold text-[28px] leading-9 text-ink" accessibilityRole="header">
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
