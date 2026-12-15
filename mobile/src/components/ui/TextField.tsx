/**
 * TextField — labelled text input (UI_UX_GUIDE §5). PasswordField, PhoneField and TextArea are built on it.
 *
 * Accepts every React Native `TextInputProps` (value, onChangeText, onBlur, keyboardType, returnKeyType, …)
 * except `style` and `editable`, plus:
 *
 * | Prop           | Type                  | Default | Notes |
 * |----------------|-----------------------|---------|-------|
 * | label          | string                | —       | Shown above the box (label token). Also the input's accessibilityLabel. |
 * | helperText     | string                | —       | Caption below the box. Hidden while `error` is set. |
 * | error          | string                | —       | Red border + red caption below. Announced to screen readers. |
 * | disabled       | boolean               | false   | Not editable, muted fill and text. |
 * | left / right   | ReactNode             | —       | Accessories inside the box (prefix chip, eye toggle, icons). |
 * | showCount      | boolean               | false   | Shows "12/200"; needs `maxLength`. |
 * | multiline      | boolean               | false   | Min height 96, text starts at the top. |
 * | containerStyle | StyleProp<ViewStyle>  | —       | Style of the outer wrapper (label + box + caption). |
 * | inputStyle     | StyleProp<TextStyle>  | —       | Extra style for the TextInput itself. |
 * | ref            | Ref<TextInputInstance>        | —       | Forwarded to the TextInput (focus(), blur()). |
 *
 * States: default (1 px `border`), focused (1.5 px `primary`), error (1.5 px `error`), disabled.
 * Tapping anywhere in the box focuses the input.
 */
import { useCallback, useRef, useState, type ReactNode, type Ref, type RefObject } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, radius, spacing, typography } from '../../theme';

export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'editable'> {
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  left?: ReactNode;
  right?: ReactNode;
  showCount?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  ref?: Ref<TextInputInstance>;
}

const FIELD_HEIGHT = 52;
const MULTILINE_MIN_HEIGHT = 96;

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as RefObject<T | null>).current = value;
}

export function TextField({
  label,
  helperText,
  error,
  disabled = false,
  left,
  right,
  showCount = false,
  containerStyle,
  inputStyle,
  multiline = false,
  maxLength,
  value,
  onFocus,
  onBlur,
  ref,
  accessibilityLabel,
  accessibilityHint,
  placeholderTextColor,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInputInstance | null>(null);

  const setRefs = useCallback(
    (node: TextInputInstance | null) => {
      inputRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  const focus = () => inputRef.current?.focus();
  const hasError = Boolean(error);
  const borderWidth = hasError || focused ? 1.5 : 1;
  const borderColor = hasError ? colors.error : focused ? colors.primary : colors.border;
  // Keep the text in the same place when the border gets thicker.
  const paddingHorizontal = spacing.md - (borderWidth - 1);
  const caption = error ?? helperText;
  const count = showCount && maxLength ? `${(value ?? '').length}/${maxLength}` : null;

  return (
    <View style={containerStyle}>
      {label ? (
        <Text style={styles.label} onPress={disabled ? undefined : focus} accessible={false}>
          {label}
        </Text>
      ) : null}

      <Pressable
        onPress={focus}
        disabled={disabled}
        accessible={false}
        style={[
          styles.box,
          multiline ? styles.boxMultiline : styles.boxSingle,
          { borderWidth, borderColor, paddingHorizontal },
          disabled && styles.boxDisabled,
        ]}
      >
        {left}
        <View style={styles.inputColumn}>
          <TextInput
            ref={setRefs}
            value={value}
            maxLength={maxLength}
            multiline={multiline}
            editable={!disabled}
            placeholderTextColor={placeholderTextColor ?? colors.textMuted}
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityHint={error ?? accessibilityHint ?? helperText}
            accessibilityState={{ disabled }}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={[
              styles.input,
              multiline ? styles.inputMultiline : styles.inputSingle,
              disabled && styles.inputDisabled,
              inputStyle,
            ]}
            {...inputProps}
          />
          {multiline && count ? <Text style={styles.countInside}>{count}</Text> : null}
        </View>
        {right}
      </Pressable>

      {caption || (count && !multiline) ? (
        <View style={styles.captionRow}>
          {caption ? (
            <Text
              style={[styles.caption, hasError && styles.captionError]}
              accessibilityLiveRegion={hasError ? 'polite' : 'none'}
              accessibilityRole={hasError ? 'alert' : undefined}
            >
              {caption}
            </Text>
          ) : (
            <View style={styles.flex} />
          )}
          {count && !multiline ? <Text style={styles.count}>{count}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  label: {
    ...typography.label,
    color: colors.charcoal,
    marginBottom: spacing.xs,
  },
  box: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  boxSingle: {
    minHeight: FIELD_HEIGHT,
    alignItems: 'center',
  },
  boxMultiline: {
    minHeight: MULTILINE_MIN_HEIGHT,
    alignItems: 'flex-start',
  },
  boxDisabled: {
    backgroundColor: colors.background,
  },
  inputColumn: {
    flex: 1,
    alignSelf: 'stretch',
  },
  input: {
    fontFamily: fonts.regular,
    fontSize: typography.body.fontSize,
    color: colors.charcoal,
    includeFontPadding: false,
  },
  inputSingle: {
    flex: 1,
    minHeight: FIELD_HEIGHT - 4,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  inputMultiline: {
    flex: 1,
    minHeight: MULTILINE_MIN_HEIGHT - spacing.sm * 2,
    lineHeight: typography.body.lineHeight,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    textAlignVertical: 'top',
  },
  inputDisabled: {
    color: colors.textSecondary,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  captionError: {
    color: colors.errorText,
  },
  count: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  countInside: {
    ...typography.caption,
    color: colors.textSecondary,
    alignSelf: 'flex-end',
    marginBottom: spacing.xs,
  },
});
