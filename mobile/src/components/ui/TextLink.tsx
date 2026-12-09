/**
 * TextLink — styled with NativeWind.
 *
 * TextLink — tappable orange text ("Forgot password?", "See all", "Create account").
 * The touch target is padded to 48 dp without changing the layout.
 *
 * | Prop               | Type                  | Default | Notes |
 * |--------------------|-----------------------|---------|-------|
 * | label              | string                | —       | |
 * | onPress            | () => void            | —       | |
 * | inverse            | boolean               | false   | For dark backgrounds: brand orange `primary` instead of `primaryText`. |
 * | muted              | boolean               | false   | Charcoal/white text instead of orange (secondary links). |
 * | leftIcon           | IconName              | —       | e.g. 'arrow-back' for "Back to customer app". |
 * | disabled           | boolean               | false   | |
 * | accessibilityLabel | string                | label   | |
 * | className          | string                | —       | Extra NativeWind classes (e.g. `self-end`). |
 * | style              | StyleProp<ViewStyle>  | —       | |
 * | testID             | string                | —       | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../../theme';
import type { IconName } from './types';

export interface TextLinkProps {
  label: string;
  onPress: () => void;
  inverse?: boolean;
  muted?: boolean;
  leftIcon?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function TextLink({
  label,
  onPress,
  inverse = false,
  muted = false,
  leftIcon,
  disabled = false,
  accessibilityLabel,
  className = '',
  style,
  testID,
}: TextLinkProps) {
  // [text class, icon colour] chosen from the two flags.
  const [textClass, iconColor] = muted
    ? inverse
      ? ['text-white', colors.white]
      : ['text-ink', colors.charcoal]
    : inverse
      ? ['text-primary', colors.primary]
      : ['text-primary-text', colors.primaryText];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      testID={testID}
      className={`min-h-6 flex-row items-center gap-1 active:opacity-60 ${disabled ? 'opacity-40' : ''} ${className}`}
      style={style}
    >
      {leftIcon ? <Ionicons name={leftIcon} size={18} color={iconColor} /> : null}
      <Text className={`font-poppins-semibold text-[15px] leading-[22px] ${textClass}`}>{label}</Text>
    </Pressable>
  );
}
