/**
 * BottomSheet — modal sheet from the bottom (radius 24 top, `sheet` shadow, grab handle).
 * Closes on backdrop tap and Android back (UI_UX_GUIDE §12).
 *
 * | Prop      | Type        | Default | Notes |
 * |-----------|-------------|---------|-------|
 * | visible   | boolean     | —       | |
 * | title     | string      | —       | h2 heading. |
 * | message   | string      | —       | Body text under the title. |
 * | onClose   | () => void  | —       | Backdrop, back button. Ignored while `busy`. |
 * | busy      | boolean     | false   | Blocks closing while a request runs. |
 * | children  | ReactNode   | —       | |
 * | testID    | string      | —       | |
 */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, layout, radius, shadows, spacing, typography } from '../../theme';

export interface BottomSheetProps {
  visible: boolean;
  title: string;
  message?: string;
  onClose: () => void;
  busy?: boolean;
  children?: ReactNode;
  testID?: string;
}

export function BottomSheet({
  visible,
  title,
  message,
  onClose,
  busy = false,
  children,
  testID,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
      testID={testID}
    >
      <KeyboardAvoidingView style={styles.root} behavior="padding">
        <Pressable
          style={styles.backdrop}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close"
          importantForAccessibility="no"
        />
        <View
          style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}
          accessibilityViewIsModal
        >
          <View style={styles.handle} />
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    gap: spacing.md,
    ...shadows.sheet,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginBottom: spacing.xs,
  },
  title: { ...typography.h2, color: colors.charcoal },
  message: { ...typography.body, color: colors.textSecondary, marginTop: -spacing.xs },
});
