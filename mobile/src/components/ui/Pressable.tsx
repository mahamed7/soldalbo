/**
 * Pressable — React Native's Pressable for styles that change while pressed.
 *
 * NativeWind replaces Pressable on the phone and drops a `style` that is a function, so the
 * background, border, padding and layout all disappear. This version keeps the pressed state itself
 * and always passes a plain style. Use it whenever `style` is `({ pressed }) => ...`.
 */
import { useState } from 'react';
import {
  Pressable as NativePressable,
  type PressableProps as NativePressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export interface PressableProps extends Omit<NativePressableProps, 'style'> {
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
}

export function Pressable({ style, onPressIn, onPressOut, ...rest }: PressableProps) {
  const [pressed, setPressed] = useState(false);
  return (
    <NativePressable
      {...rest}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      style={typeof style === 'function' ? style({ pressed }) : style}
    />
  );
}
