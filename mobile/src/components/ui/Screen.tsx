/**
 * Screen — page wrapper: safe areas, 20 dp side padding, optional scroll, keyboard avoiding.
 *
 * | Prop                  | Type                              | Default                 | Notes |
 * |-----------------------|-----------------------------------|-------------------------|-------|
 * | children              | ReactNode                         | —                       | |
 * | scroll                | boolean                           | false                   | Wrap content in a ScrollView (taps on inputs/buttons still work with the keyboard open). |
 * | padded                | boolean                           | true                    | 20 dp horizontal padding (and 16 top / 24 bottom when scrolling). |
 * | header                | ReactNode                         | —                       | Fixed above the content, outside the padding (usually <AppHeader />). |
 * | footer                | ReactNode                         | —                       | Sticky bottom bar (e.g. "Place order · $12.50"); stays above the keyboard. |
 * | edges                 | ('top'\|'bottom'\|'left'\|'right')[] | all four             | Safe-area edges to pad. Use ['bottom','left','right'] with a header that paints behind the status bar (AppHeader `safeTop`). |
 * | backgroundColor       | string                            | colors.background       | e.g. colors.charcoal for the admin login. |
 * | statusBarStyle        | 'light' \| 'dark'                 | —                       | Renders an expo-status-bar for this screen (light = white icons on dark backgrounds). |
 * | keyboardAvoiding      | boolean                           | true                    | Lift content and footer above the keyboard. |
 * | refreshControl        | ReactElement<RefreshControlProps> | —                       | Pull to refresh (scroll only). |
 * | contentContainerStyle | StyleProp<ViewStyle>              | —                       | Extra style for the content (e.g. `{ gap: 16 }` or `{ justifyContent: 'center' }`). |
 * | testID                | string                            | —                       | |
 *
 * For long lists use a FlatList inside a non-scrolling Screen (`scroll={false}`, `padded={false}`).
 */
import type { ReactElement, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, layout, spacing } from '../../theme';

export interface ScreenProps {
  children?: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  edges?: Edge[];
  backgroundColor?: string;
  statusBarStyle?: 'light' | 'dark';
  keyboardAvoiding?: boolean;
  refreshControl?: ReactElement<RefreshControlProps>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

const ALL_EDGES: Edge[] = ['top', 'bottom', 'left', 'right'];

export function Screen({
  children,
  scroll = false,
  padded = true,
  header,
  footer,
  edges = ALL_EDGES,
  backgroundColor = colors.background,
  statusBarStyle,
  keyboardAvoiding = true,
  refreshControl,
  contentContainerStyle,
  testID,
}: ScreenProps) {
  const padding: ViewStyle = padded
    ? {
        paddingHorizontal: layout.screenPadding,
        paddingTop: scroll ? spacing.md : 0,
        paddingBottom: scroll ? spacing.xl : 0,
      }
    : {};

  const content = scroll ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.grow, padding, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, padding, contentContainerStyle]}>{children}</View>
  );

  const body = (
    <>
      {content}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </>
  );

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor }]} edges={edges} testID={testID}>
      {statusBarStyle ? <StatusBar style={statusBarStyle} /> : null}
      {header}
      {keyboardAvoiding ? (
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
