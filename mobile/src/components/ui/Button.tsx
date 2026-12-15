/**
 * Button — styled with NativeWind: each prop picks a set of Tailwind classes (see VARIANTS and SIZES).
 *
 * Button — the app's only tappable button with a text label (UI_UX_GUIDE §5).
 *
 * | Prop               | Type                                                        | Default     | Notes |
 * |--------------------|-------------------------------------------------------------|-------------|-------|
 * | title              | string                                                      | —           | Label text. |
 * | onPress            | () => void                                                  | —           | Not called while `disabled` or `loading`. |
 * | variant            | 'primary' \| 'secondary' \| 'outline' \| 'ghost' \| 'danger' | 'primary'   | primary = orange fill, secondary = charcoal fill, outline = 1.5 px border, ghost = orange text only, danger = red fill. |
 * | size               | 'lg' \| 'md' \| 'sm'                                        | 'lg'        | Min heights 52 / 44 / 36. md and sm get hitSlop so the touch target stays ≥ 48 dp. |
 * | fullWidth          | boolean                                                     | size==='lg' | Stretch to the parent's width. |
 * | loading            | boolean                                                     | false       | Spinner replaces the label; the width does not change; presses are ignored. |
 * | disabled           | boolean                                                     | false       | 40 % opacity. |
 * | leftIcon           | IconName                                                    | —           | Ionicons name shown before the label. |
 * | inverse            | boolean                                                     | false       | For dark backgrounds: outline gets a white border/label, ghost a white label. |
 * | accessibilityLabel | string                                                      | title       | |
 * | accessibilityHint  | string                                                      | —           | |
 * | className          | string                                                      | —           | Extra NativeWind classes for the outer button (e.g. `flex-1` in a button row). |
 * | style              | StyleProp<ViewStyle>                                        | —           | Outer style, for values classes cannot express. |
 * | testID             | string                                                      | —           | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../../theme';
import { hitSlopFor, type IconName } from './types';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'lg' | 'md' | 'sm';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: IconName;
  inverse?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const HEIGHT: Record<ButtonSize, number> = { lg: 52, md: 44, sm: 36 };

/** Classes for each size: minimum height and side padding (20/16/12 px). */
const SIZES: Record<ButtonSize, string> = {
  lg: 'min-h-[52px] px-6',
  md: 'min-h-[44px] px-4',
  sm: 'min-h-[36px] px-3',
};

/**
 * Classes for each variant. `box` styles the button, `label` the text; `icon` is the colour
 * passed to the icon and spinner, which take a colour value rather than a class.
 * `active:` classes apply while the button is pressed.
 */
interface VariantClasses {
  box: string;
  label: string;
  icon: string;
}

function variantClasses(variant: ButtonVariant, inverse: boolean): VariantClasses {
  switch (variant) {
    case 'secondary':
      return { box: 'bg-ink active:opacity-[0.85]', label: 'text-white', icon: colors.white };
    case 'outline':
      return inverse
        ? { box: 'bg-transparent border-[1.5px] border-white active:opacity-70', label: 'text-white', icon: colors.white }
        : { box: 'bg-surface border-[1.5px] border-line active:bg-background', label: 'text-ink', icon: colors.charcoal };
    case 'ghost':
      return inverse
        ? { box: 'bg-transparent active:opacity-70', label: 'text-white', icon: colors.white }
        : { box: 'bg-transparent active:bg-primary-soft', label: 'text-primary-text', icon: colors.primaryText };
    case 'danger':
      return { box: 'bg-danger active:opacity-[0.85]', label: 'text-white', icon: colors.white };
    case 'primary':
    default:
      return { box: 'bg-primary active:bg-primary-pressed', label: 'text-white', icon: colors.white };
  }
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  fullWidth,
  loading = false,
  disabled = false,
  leftIcon,
  inverse = false,
  accessibilityLabel,
  accessibilityHint,
  className = '',
  style,
  testID,
}: ButtonProps) {
  const v = variantClasses(variant, inverse);
  const stretch = fullWidth ?? size === 'lg';
  const inactive = disabled || loading;
  const iconSize = size === 'sm' ? 18 : 20;
  // On web a className beats a style, so leave alignment to the caller when they set it.
  const alignment = StyleSheet.flatten(style)?.alignSelf ? '' : stretch ? 'self-stretch' : 'self-start';
  // A disabled filled button turns neutral grey: white text on a faded colour is hard to read.
  const greyed = disabled && !loading && variant !== 'ghost' && !inverse;
  const labelColor = greyed ? 'text-ink-secondary' : v.label;
  const iconColor = greyed ? colors.textSecondary : v.icon;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      hitSlop={hitSlopFor(HEIGHT[size])}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      className={[
        'items-center justify-center rounded-md py-1',
        SIZES[size],
        greyed ? 'bg-line' : v.box,
        alignment,
        disabled && !greyed ? 'opacity-40' : '',
        className,
      ].join(' ')}
      style={style}
    >
      {/* The label stays in the layout while loading so the width never jumps. */}
      <View className={`flex-row items-center justify-center gap-2 ${loading ? 'opacity-0' : ''}`}>
        {leftIcon ? <Ionicons name={leftIcon} size={iconSize} color={iconColor} /> : null}
        <Text className={`text-center font-poppins-semibold text-base leading-6 ${labelColor}`} numberOfLines={2}>
          {title}
        </Text>
      </View>
      {loading ? (
        <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
          <ActivityIndicator color={v.icon} testID={testID ? `${testID}-spinner` : 'button-spinner'} />
        </View>
      ) : null}
    </Pressable>
  );
}
