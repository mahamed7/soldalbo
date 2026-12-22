// Customer bottom navigation (UI_UX_GUIDE §5, §7): Explore · Orders · Profile.
// 64 dp + safe area, surface background, top border; active = primary filled icon + label.
// The cart is not a tab: screens show the floating ViewCartBar instead.
import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, typography } from '../../../src/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TAB_BAR_HEIGHT = 64;

const TABS: { name: string; title: string; icon: IconName; activeIcon: IconName }[] = [
  { name: 'explore', title: 'Explore', icon: 'compass-outline', activeIcon: 'compass' },
  { name: 'orders', title: 'Orders', icon: 'receipt-outline', activeIcon: 'receipt' },
  { name: 'profile', title: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

export default function CustomerTabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingTop: 6,
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarAccessibilityLabel: tab.title,
            tabBarButtonTestID: `tab-${tab.name}`,
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? tab.activeIcon : tab.icon}
                size={24}
                color={focused ? colors.primary : colors.textSecondary}
              />
            ),
            // Label text uses primaryText when active: orange text must pass AA (D-15).
            tabBarLabel: ({ focused }) => (
              <Text
                style={{
                  ...typography.label,
                  fontFamily: focused ? fonts.semibold : fonts.medium,
                  color: focused ? colors.primaryText : colors.textSecondary,
                }}
                numberOfLines={1}
              >
                {tab.title}
              </Text>
            ),
          }}
        />
      ))}
      {/* home.tsx only redirects to Explore, so it has no tab. */}
      <Tabs.Screen name="home" options={{ href: null }} />
    </Tabs>
  );
}
