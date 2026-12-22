/**
 * SearchBar — 48 h pill search input with a search icon and a clear button (UI_UX_GUIDE §5).
 *
 * | Prop            | Type                      | Default                          | Notes |
 * |-----------------|---------------------------|----------------------------------|-------|
 * | value           | string                    | ''                               | |
 * | onChangeText    | (text: string) => void    | —                                | |
 * | placeholder     | string                    | 'Search restaurants or dishes'   | Also the accessibilityLabel. |
 * | onSubmit        | (text: string) => void    | —                                | Keyboard "search" key. |
 * | onClear         | () => void                | onChangeText('')                 | Clear (✕) button, shown when value is not empty. |
 * | onPress         | () => void                | —                                | Read-only mode: the bar is one button. |
 * | maxLength       | number                    | 100                              | Keep at or below the server's limit for the endpoint. |
 * | autoFocus       | boolean                   | false                            | |
 * | ref             | Ref<TextInputInstance>            | —                                | |
 * | style           | StyleProp<ViewStyle>      | —                                | |
 * | testID          | string                    | —                                | |
 */
import type { Ref } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, layout, radius, spacing, typography } from '../../theme';
import { Pressable } from './Pressable';

export interface SearchBarProps {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  onSubmit?: (text: string) => void;
  onClear?: () => void;
  onPress?: () => void;
  maxLength?: number;
  autoFocus?: boolean;
  ref?: Ref<TextInputInstance>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SearchBar({
  value = '',
  onChangeText,
  placeholder = 'Search restaurants or dishes',
  onSubmit,
  onClear,
  onPress,
  maxLength = 100,
  autoFocus,
  ref,
  style,
  testID,
}: SearchBarProps) {
  const icon = <Ionicons name="search-outline" size={20} color={colors.textSecondary} />;

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        style={({ pressed }) => [styles.bar, pressed && styles.pressed, style]}
      >
        {icon}
        <Text style={[styles.text, !value && styles.placeholder]} numberOfLines={1}>
          {value || placeholder}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={[styles.bar, style]} testID={testID}>
      {icon}
      <TextInput
        maxLength={maxLength}
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.primary}
        cursorColor={colors.primary}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={(e) => onSubmit?.(e.nativeEvent.text)}
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        style={[styles.text, styles.input]}
      />
      {value ? (
        <Pressable
          onPress={() => (onClear ? onClear() : onChangeText?.(''))}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={2}
          style={styles.clear}
        >
          <Ionicons name="close-circle" size={20} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.xxs,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  pressed: { backgroundColor: colors.background },
  text: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: typography.body.fontSize,
    color: colors.charcoal,
    includeFontPadding: false,
  },
  placeholder: { color: colors.textSecondary },
  input: { paddingVertical: 0, minHeight: 46, marginRight: spacing.sm },
  clear: {
    width: layout.minTouch - 4,
    height: layout.minTouch - 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -spacing.sm,
  },
});
