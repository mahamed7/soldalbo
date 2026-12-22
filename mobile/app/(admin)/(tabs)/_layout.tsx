// Admin bottom navigation (UI_UX_GUIDE §8): Dashboard · Orders · Menu · More.
// The Orders tab shows the pending-orders count. Each screen draws its own charcoal AppHeader.
import Ionicons from '@expo/vector-icons/Ionicons';
import Tabs from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePendingOrdersCount } from '../../../src/hooks/admin';
import { colors, fonts, typography } from '../../../src/theme';
import type { IconName } from '../../../src/components/ui';

// Same height as the customer tab bar.
const TAB_BAR_HEIGHT = 64;

function icon(active: IconName, inactive: IconName) {
  // Same as the customer tabs: a primary icon when active, with the darker orange on the label only.
  return function TabIcon({ focused }: { focused: boolean }) {
    return (
      <Ionicons
        name={focused ? active : inactive}
        size={24}
        color={focused ? colors.primary : colors.textSecondary}
      />
    );
  };
}

export default function AdminTabsLayout() {
  const insets = useSafeAreaInsets();
  const { data: pending } = usePendingOrdersCount();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingTop: 6,
        },
        tabBarLabelStyle: { ...typography.label, fontFamily: fonts.medium },
        tabBarBadgeStyle: {
          backgroundColor: colors.error,
          color: colors.white,
          fontFamily: fonts.semibold,
          fontSize: 11,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: icon('grid', 'grid-outline'),
          tabBarButtonTestID: 'tab-dashboard',
        }}
      />
      <Tabs.Screen
        name="order-queue"
        options={{
          title: 'Orders',
          tabBarIcon: icon('receipt', 'receipt-outline'),
          tabBarBadge: pending ? (pending > 99 ? '99+' : pending) : undefined,
          tabBarAccessibilityLabel: pending ? `Orders, ${pending} pending` : 'Orders',
          tabBarButtonTestID: 'tab-orders',
        }}
      />
      <Tabs.Screen
        name="menu"
        options={{
          title: 'Menu',
          tabBarIcon: icon('restaurant', 'restaurant-outline'),
          tabBarButtonTestID: 'tab-menu',
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'More',
          tabBarIcon: icon('menu', 'menu-outline'),
          tabBarButtonTestID: 'tab-more',
        }}
      />
    </Tabs>
  );
}
