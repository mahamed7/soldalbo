/**
 * InfoRow — label on the left, value on the right (totals, payment facts).
 *
 * | Prop     | Type        | Default | Notes |
 * |----------|-------------|---------|-------|
 * | label    | string      | —       | |
 * | value    | string \| ReactNode | — | A string is rendered as text; pass a node for prices/links. |
 * | strong   | boolean     | false   | Bold row (Total). |
 * | selectable | boolean   | false   | Long-press to copy the value (references, phones). |
 * | testID   | string      | —       | |
 */
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, spacing, typography } from '../../theme';

export interface InfoRowProps {
  label: string;
  value: ReactNode;
  strong?: boolean;
  selectable?: boolean;
  testID?: string;
}

export function InfoRow({ label, value, strong = false, selectable = false, testID }: InfoRowProps) {
  return (
    <View style={styles.row} testID={testID}>
      <Text style={[styles.label, strong && styles.strongLabel]}>{label}</Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text style={[styles.value, strong && styles.strongValue]} selectable={selectable}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 28,
  },
  label: { ...typography.body, color: colors.textSecondary, flexShrink: 0 },
  strongLabel: { ...typography.h3, color: colors.charcoal },
  value: { ...typography.bodyMedium, color: colors.charcoal, flexShrink: 1, textAlign: 'right' },
  strongValue: { fontFamily: fonts.semibold },
});
