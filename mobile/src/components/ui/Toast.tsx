/**
 * Toast — the visual part of a toast: charcoal pill, white text, optional icon and action
 * (UI_UX_GUIDE §5). Screens do not render it directly: call `useToast()` (see ToastProvider.tsx).
 *
 * | Prop    | Type                                   | Default   | Notes |
 * |---------|----------------------------------------|-----------|-------|
 * | message | string                                 | —         | |
 * | variant | 'default' \| 'success' \| 'error'      | 'default' | success = green check icon; error = red alert icon. |
 * | action  | { label: string; onPress: () => void } | —         | e.g. { label: 'Undo', onPress: restoreItem }. |
 * | style   | StyleProp<ViewStyle>                   | —         | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing, typography } from '../../theme';
import { TextLink } from './TextLink';

export type ToastVariant = 'default' | 'success' | 'error';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastProps {
  message: string;
  variant?: ToastVariant;
  action?: ToastAction;
  style?: StyleProp<ViewStyle>;
}

export function Toast({ message, variant = 'default', action, style }: ToastProps) {
  return (
    <View style={[styles.toast, style]} accessibilityLiveRegion="polite" accessibilityRole="alert">
      {variant === 'success' ? (
        <Ionicons name="checkmark-circle" size={20} color={colors.success} />
      ) : variant === 'error' ? (
        <Ionicons name="alert-circle" size={20} color={colors.error} />
      ) : null}
      <Text style={styles.message}>{message}</Text>
      {action ? <TextLink label={action.label} onPress={action.onPress} inverse /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.charcoal,
    ...shadows.sheet,
  },
  message: {
    ...typography.body,
    color: colors.white,
    flex: 1,
  },
});
