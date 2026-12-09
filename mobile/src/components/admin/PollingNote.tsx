/**
 * PollingNote — "Updated 1 min ago · refreshes every 20 s" under live lists (A3).
 *
 * | Prop        | Type    | Default | Notes |
 * |-------------|---------|---------|-------|
 * | updatedAt   | number  | —       | React Query dataUpdatedAt (ms). 0 hides the note. |
 * | intervalMs  | number  | —       | Polling interval. |
 */
import { useEffect, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../../theme';

export interface PollingNoteProps {
  updatedAt: number;
  intervalMs: number;
}

function ago(ms: number) {
  const s = Math.floor(ms / 1000);
  if (s < 15) return 'just now';
  if (s < 60) return `${s} s ago`;
  return `${Math.floor(s / 60)} min ago`;
}

export function PollingNote({ updatedAt, intervalMs }: PollingNoteProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);
  if (!updatedAt) return null;
  return (
    <View style={styles.row}>
      <Ionicons name="refresh-outline" size={14} color={colors.textSecondary} />
      <Text style={styles.text}>
        Updated {ago(Math.max(0, now - updatedAt))} · refreshes every {Math.round(intervalMs / 1000)} s
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  text: { ...typography.caption, color: colors.textSecondary },
});
