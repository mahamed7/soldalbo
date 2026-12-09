/**
 * ConfirmDialog — centred modal (radius 24) with title, message and two buttons: outline Cancel +
 * primary/danger Confirm (UI_UX_GUIDE §5). Used for reject/cancel order, delete item,
 * confirm/reject payment, log out, "Start a new cart?".
 *
 * | Prop         | Type                    | Default   | Notes |
 * |--------------|-------------------------|-----------|-------|
 * | visible      | boolean                 | —         | |
 * | title        | string                  | —         | |
 * | message      | string                  | —         | |
 * | confirmLabel | string                  | 'Confirm' | |
 * | cancelLabel  | string                  | 'Cancel'  | |
 * | tone         | 'primary' \| 'danger'   | 'primary' | Confirm button colour; use danger for destructive actions. |
 * | onConfirm    | () => void              | —         | The dialog does not close itself: set visible=false when done. |
 * | onCancel     | () => void              | —         | Also called by the Android back button and a tap on the backdrop. |
 * | loading      | boolean                 | false     | Spinner on Confirm; Cancel, back and backdrop are disabled. |
 * | confirmDisabled | boolean              | false     | e.g. until a required reason is typed. |
 * | children     | ReactNode               | —         | Extra content between message and buttons (e.g. a reason TextArea). |
 * | testID       | string                  | —         | Buttons get `${testID}-confirm` / `-cancel` (default prefix 'confirm-dialog'). |
 */
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, layout, radius, shadows, spacing, typography } from '../../theme';
import { Button } from './Button';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  confirmDisabled?: boolean;
  children?: ReactNode;
  testID?: string;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  onConfirm,
  onCancel,
  loading = false,
  confirmDisabled = false,
  children,
  testID = 'confirm-dialog',
}: ConfirmDialogProps) {
  const cancel = () => {
    if (!loading) onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={cancel}
      testID={testID}
    >
      <KeyboardAvoidingView style={styles.root} behavior="padding">
        {/* Backdrop: charcoal at 50 % (UI_UX_GUIDE `overlay`). */}
        <Pressable
          style={styles.backdrop}
          onPress={cancel}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
          importantForAccessibility="no"
        />
        <View
          style={styles.card}
          accessibilityViewIsModal
          accessibilityRole="alert"
          accessibilityLabel={title}
        >
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            {message ? <Text style={styles.message}>{message}</Text> : null}
            {children}
          </ScrollView>
          <View style={styles.buttons}>
            <Button
              title={cancelLabel}
              onPress={cancel}
              variant="outline"
              size="md"
              disabled={loading}
              style={styles.button}
              testID={`${testID}-cancel`}
            />
            <Button
              title={confirmLabel}
              onPress={onConfirm}
              variant={tone === 'danger' ? 'danger' : 'primary'}
              size="md"
              loading={loading}
              disabled={confirmDisabled}
              style={styles.button}
              testID={`${testID}-confirm`}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: layout.screenPadding,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.charcoal,
    opacity: 0.5,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...shadows.sheet,
  },
  content: { gap: spacing.sm },
  title: { ...typography.h2, color: colors.charcoal },
  message: { ...typography.body, color: colors.textSecondary },
  buttons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  button: { flex: 1, alignSelf: 'auto' },
});
