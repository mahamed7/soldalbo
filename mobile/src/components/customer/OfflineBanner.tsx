/**
 * OfflineBanner — charcoal "You're offline" banner (UI_UX_GUIDE §9) shown above saved data when
 * the last refresh failed for lack of a connection. Renders nothing for other errors.
 *
 * | Prop  | Type                 | Default | Notes |
 * |-------|----------------------|---------|-------|
 * | error | unknown              | —       | React Query `error`. |
 * | style | StyleProp<ViewStyle> | —       | |
 */
import type { StyleProp, ViewStyle } from 'react-native';
import { Banner } from '../ui';
import { isNetworkError } from './display';

export function OfflineBanner({ error, style }: { error: unknown; style?: StyleProp<ViewStyle> }) {
  if (!isNetworkError(error)) return null;
  return (
    <Banner
      tone="dark"
      title="You're offline"
      message="Anything shown here may be out of date. Pull down to refresh when you're back online."
      style={style}
      testID="offline-banner"
    />
  );
}
