/**
 * ErrorState — icon in an `errorSoft` circle, message and a **Try again** button (UI_UX_GUIDE §5).
 *
 * | Prop       | Type        | Default                                    | Notes |
 * |------------|-------------|--------------------------------------------|-------|
 * | error      | unknown     | —                                          | An AppError / Error: its `message` is shown when `message` is not set. |
 * | message    | string      | error.message or "Something went wrong…"  | |
 * | title      | string      | "Couldn't load this"                       | |
 * | onRetry    | () => void  | —                                          | Without it no button is shown. |
 * | retryLabel | string      | 'Try again'                                | |
 * | retrying   | boolean     | false                                      | Spinner in the button (e.g. React Query `isRefetching`). |
 * | style      | StyleProp<ViewStyle> | —                                 | |
 * | testID     | string      | —                                          | |
 *
 * Offline errors (AppError code NETWORK_ERROR) get a cloud-offline icon.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../../theme';
import { Button } from './Button';
import { stateStyles as styles } from './EmptyState';

export interface ErrorStateProps {
  error?: unknown;
  message?: string;
  title?: string;
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const DEFAULT_MESSAGE = 'Something went wrong. Please try again.';

function isOffline(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'NETWORK_ERROR';
}

export function ErrorState({
  error,
  message,
  title = "Couldn't load this",
  onRetry,
  retryLabel = 'Try again',
  retrying = false,
  style,
  testID,
}: ErrorStateProps) {
  const text = message ?? (error instanceof Error && error.message ? error.message : DEFAULT_MESSAGE);

  return (
    <View style={[styles.wrap, style]} testID={testID} accessibilityLiveRegion="polite">
      <View style={[styles.circle, { backgroundColor: colors.errorSoft }]}>
        <Ionicons
          name={isOffline(error) ? 'cloud-offline-outline' : 'alert-circle-outline'}
          size={40}
          color={colors.error}
        />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.message}>{text}</Text>
      {onRetry ? (
        <Button
          title={retryLabel}
          onPress={onRetry}
          loading={retrying}
          variant="outline"
          size="md"
          leftIcon="refresh-outline"
          style={styles.action}
        />
      ) : null}
    </View>
  );
}
