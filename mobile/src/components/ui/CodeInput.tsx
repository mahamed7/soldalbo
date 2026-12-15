/**
 * CodeInput — one-time code shown as separate digit boxes (reset password: 6 digits).
 * A single hidden TextInput receives the typing, so paste and SMS autofill work.
 *
 * | Prop         | Type                    | Default        | Notes |
 * |--------------|-------------------------|----------------|-------|
 * | value        | string                  | —              | Digits only; anything else is stripped. |
 * | onChangeText | (code: string) => void  | —              | |
 * | onBlur       | () => void              | —              | For react-hook-form. |
 * | length       | number                  | 6              | |
 * | label        | string                  | —              | Shown above; also the accessibility label. |
 * | error        | string                  | —              | Red boxes + caption below. |
 * | autoFocus    | boolean                 | false          | |
 * | onComplete   | (code: string) => void  | —              | Called when the last digit is typed. |
 * | ref          | Ref<TextInputInstance>          | —              | |
 * | testID       | string                  | 'code-input'   | The TextInput's testID. |
 */
import { useCallback, useRef, useState, type Ref, type RefObject } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { colors, fonts, radius, spacing, typography } from '../../theme';

export interface CodeInputProps {
  value: string;
  onChangeText: (code: string) => void;
  onBlur?: () => void;
  length?: number;
  label?: string;
  error?: string;
  autoFocus?: boolean;
  onComplete?: (code: string) => void;
  ref?: Ref<TextInputInstance>;
  testID?: string;
}

export function CodeInput({
  value,
  onChangeText,
  onBlur,
  length = 6,
  label,
  error,
  autoFocus = false,
  onComplete,
  ref,
  testID = 'code-input',
}: CodeInputProps) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInputInstance | null>(null);
  const setRefs = useCallback(
    (node: TextInputInstance | null) => {
      inputRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as RefObject<TextInputInstance | null>).current = node;
    },
    [ref],
  );

  const digits = value.split('');
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable onPress={() => inputRef.current?.focus()} accessible={false} style={styles.row}>
        {Array.from({ length }, (_, i) => {
          const active = focused && i === activeIndex;
          return (
            <View
              key={i}
              style={[
                styles.box,
                active && styles.boxActive,
                error ? styles.boxError : null,
              ]}
            >
              <Text style={styles.digit} maxFontSizeMultiplier={1.2}>
                {digits[i] ?? ''}
              </Text>
            </View>
          );
        })}
        <TextInput
          ref={setRefs}
          value={value}
          onChangeText={(text) => {
            const clean = text.replace(/\D/g, '').slice(0, length);
            onChangeText(clean);
            if (clean.length === length) onComplete?.(clean);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          maxLength={length}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoFocus={autoFocus}
          caretHidden
          contextMenuHidden={false}
          accessibilityLabel={label ?? `${length}-digit code`}
          accessibilityHint={error}
          testID={testID}
          style={styles.hiddenInput}
        />
      </Pressable>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...typography.label, color: colors.charcoal, marginBottom: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.xs },
  box: {
    flex: 1,
    maxWidth: 52,
    aspectRatio: 0.85,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: colors.primary, borderWidth: 1.5 },
  boxError: { borderColor: colors.error, borderWidth: 1.5 },
  digit: { fontFamily: fonts.semibold, fontSize: typography.h2.fontSize, color: colors.charcoal },
  // Covers the boxes so taps focus it; its own text and caret are invisible.
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 1,
  },
  error: { ...typography.caption, color: colors.errorText, marginTop: spacing.xxs },
});
