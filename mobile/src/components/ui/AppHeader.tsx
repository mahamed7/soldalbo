/**
 * AppHeader — 56 h top bar: back chevron, centred title (h3), optional right action (UI_UX_GUIDE §5).
 *
 * | Prop        | Type                                                   | Default            | Notes |
 * |-------------|--------------------------------------------------------|--------------------|-------|
 * | title       | string                                                 | —                  | Omit for a back-only header (Login). |
 * | showBack    | boolean                                                | true               | |
 * | onBack      | () => void                                             | router.back()      | Falls back to router.replace('/') when there is no screen to go back to. |
 * | right       | { icon: IconName; onPress; accessibilityLabel } \| ReactNode | —            | Right action (icon button) or any element. |
 * | variant     | 'default' \| 'admin'                                   | 'default'          | admin = charcoal background, white text and icons. |
 * | safeTop     | boolean                                                | false              | Adds the status-bar inset as top padding so the background paints behind it. Pair with `<Screen edges={['bottom','left','right']}>`. |
 * | testID      | string                                                 | —                  | |
 *
 * Android hardware back is handled by the navigator and goes to the same place as the chevron.
 */
import { isValidElement, type ReactNode } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, layout, spacing, typography } from '../../theme';
import { IconButton } from './IconButton';
import type { IconName } from './types';

export interface HeaderAction {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
}

export interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: HeaderAction | ReactNode;
  variant?: 'default' | 'admin';
  safeTop?: boolean;
  testID?: string;
}

const HEADER_HEIGHT = 56;

export function goBackOrHome() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function isAction(value: unknown): value is HeaderAction {
  return typeof value === 'object' && value !== null && !isValidElement(value) && 'icon' in value;
}

export function AppHeader({
  title,
  subtitle,
  showBack = true,
  onBack,
  right,
  variant = 'default',
  safeTop = false,
  testID,
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const admin = variant === 'admin';
  const fg = admin ? colors.white : colors.charcoal;
  const subFg = admin ? colors.border : colors.textSecondary;

  return (
    <View
      testID={testID}
      style={[
        styles.wrap,
        { backgroundColor: admin ? colors.charcoal : 'transparent' },
        safeTop && { paddingTop: insets.top },
      ]}
    >
      <View style={styles.bar}>
        <View style={styles.side}>
          {showBack ? (
            <IconButton
              icon="chevron-back"
              onPress={onBack ?? goBackOrHome}
              accessibilityLabel="Go back"
              color={fg}
              testID="header-back"
            />
          ) : null}
        </View>
        {title ? (
          <View style={styles.titleWrap}>
            <Text style={[styles.title, { color: fg }]} numberOfLines={1} accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: subFg }]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={styles.flex} />
        )}
        <View style={[styles.side, styles.sideRight]}>
          {isAction(right) ? <IconButton {...right} color={fg} /> : (right as ReactNode)}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { paddingHorizontal: spacing.xxs },
  bar: {
    minHeight: HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
  },
  side: {
    minWidth: layout.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sideRight: { justifyContent: 'flex-end' },
  titleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xxs,
  },
  title: {
    ...typography.h3,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.caption,
    textAlign: 'center',
  },
});
