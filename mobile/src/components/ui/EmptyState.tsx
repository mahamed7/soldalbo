/**
 * EmptyState — icon in a 96 `primarySoft` circle, title (h3), message (caption), optional action
 * (UI_UX_GUIDE §5). Always give a clear next action when there is one.
 *
 * | Prop        | Type        | Default            | Notes |
 * |-------------|-------------|--------------------|-------|
 * | title       | string      | —                  | e.g. "Your cart is empty". |
 * | message     | string      | —                  | |
 * | icon        | IconName    | 'restaurant-outline' | |
 * | actionLabel | string      | —                  | Shown with onAction as an outline md button. |
 * | onAction    | () => void  | —                  | |
 * | style       | StyleProp<ViewStyle> | —         | |
 * | testID      | string      | —                  | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography } from '../../theme';
import { Button } from './Button';
import type { IconName } from './types';

export interface EmptyStateProps {
  title: string;
  message?: string;
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function EmptyState({
  title,
  message,
  icon = 'restaurant-outline',
  actionLabel,
  onAction,
  style,
  testID,
}: EmptyStateProps) {
  return (
    <View style={[styles.wrap, style]} testID={testID}>
      <View style={[styles.circle, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={40} color={colors.primary} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="outline" size="md" style={styles.action} />
      ) : null}
    </View>
  );
}

export const stateStyles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.xs,
  },
  circle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.h3,
    color: colors.charcoal,
    textAlign: 'center',
  },
  message: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  action: {
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
});

const styles = stateStyles;
