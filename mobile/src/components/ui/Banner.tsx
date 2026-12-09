/**
 * Banner — styled with NativeWind; `tone` picks the classes in TONES.
 *
 * Banner — inline message box: form errors, guidance ("Check your ZAAD/eDahab merchant account…"),
 * "Closed now — opens 7:00 AM", offline notice.
 *
 * | Prop    | Type                                                  | Default  | Notes |
 * |---------|-------------------------------------------------------|----------|-------|
 * | message | string                                                | —        | |
 * | title   | string                                                | —        | Optional bold first line. |
 * | tone    | 'info' \| 'success' \| 'warning' \| 'error' \| 'neutral' \| 'dark' | 'info' | Soft fill + strong icon; dark = charcoal fill, white text ("You're offline"). |
 * | icon    | IconName                                              | per tone | |
 * | className | string                                              | —        | Extra NativeWind classes. |
 * | style   | StyleProp<ViewStyle>                                  | —        | |
 * | testID  | string                                                | —        | |
 *
 * Error banners are announced to screen readers.
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../../theme';
import type { IconName } from './types';

export type BannerTone = 'info' | 'success' | 'warning' | 'error' | 'neutral' | 'dark';

export interface BannerProps {
  message: string;
  title?: string;
  tone?: BannerTone;
  icon?: IconName;
  className?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Background and text classes per tone; the icon takes a colour value. */
const TONES: Record<BannerTone, { box: string; text: string; icon: string; name: IconName }> = {
  info: { box: 'bg-info-soft', text: 'text-ink', icon: colors.info, name: 'information-circle-outline' },
  success: { box: 'bg-success-soft', text: 'text-ink', icon: colors.success, name: 'checkmark-circle-outline' },
  warning: { box: 'bg-warning-soft', text: 'text-ink', icon: colors.warning, name: 'alert-circle-outline' },
  error: { box: 'bg-danger-soft', text: 'text-ink', icon: colors.error, name: 'alert-circle-outline' },
  neutral: { box: 'bg-background', text: 'text-ink', icon: colors.textSecondary, name: 'information-circle-outline' },
  dark: { box: 'bg-ink', text: 'text-white', icon: colors.white, name: 'cloud-offline-outline' },
};

export function Banner({ message, title, tone = 'info', icon, className = '', style, testID }: BannerProps) {
  const t = TONES[tone];
  const isError = tone === 'error';
  return (
    <View
      className={`flex-row items-start gap-3 rounded-md p-3 ${t.box} ${className}`}
      style={style}
      accessible
      accessibilityRole={isError ? 'alert' : 'text'}
      accessibilityLiveRegion={isError ? 'polite' : 'none'}
      accessibilityLabel={title ? `${title}. ${message}` : message}
      testID={testID}
    >
      <Ionicons name={icon ?? t.name} size={20} color={t.icon} />
      <View className="flex-1 gap-0.5">
        {title ? <Text className={`font-poppins-semibold text-[15px] leading-[22px] ${t.text}`}>{title}</Text> : null}
        <Text className={`font-poppins text-[13px] leading-[18px] ${t.text}`}>{message}</Text>
      </View>
    </View>
  );
}
