/**
 * IconButton — 48 × 48 icon-only button (header actions, call, copy, refresh).
 *
 * | Prop               | Type        | Default          | Notes |
 * |--------------------|-------------|------------------|-------|
 * | icon               | IconName    | —                | Ionicons outline name. |
 * | onPress            | () => void  | —                | |
 * | accessibilityLabel | string      | —                | Required: icon-only buttons must say what they do. |
 * | color              | string      | colors.charcoal  | Icon colour (a theme colour). |
 * | background         | string      | —                | Circle fill, e.g. colors.successSoft for the call button. |
 * | size               | number      | 24               | Icon size. |
 * | disabled           | boolean     | false            | |
 * | testID             | string      | —                | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet } from 'react-native';
import { colors, layout } from '../../theme';
import type { IconName } from './types';
import { Pressable } from './Pressable';

export interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  color?: string;
  background?: string;
  size?: number;
  disabled?: boolean;
  testID?: string;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  color = colors.charcoal,
  background,
  size = 24,
  disabled = false,
  testID,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        background ? { backgroundColor: background } : null,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: layout.minTouch,
    height: layout.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: layout.minTouch / 2,
  },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
});
