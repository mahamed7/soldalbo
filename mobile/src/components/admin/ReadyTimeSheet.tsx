/**
 * ReadyTimeSheet — A4 "Accept" sheet: pick when the order will be ready (15/20/30/45/60 min, plus
 * the restaurant's usual prep time, which is preselected). The customer sees this time.
 *
 * | Prop           | Type                      | Default | Notes |
 * |----------------|---------------------------|---------|-------|
 * | visible        | boolean                   | —       | |
 * | orderNumber    | string                    | —       | "Accept SD-261206-0042". |
 * | defaultMinutes | number                    | 20      | Restaurant avgPrepMinutes. |
 * | onAccept       | (minutes: number) => void | —       | |
 * | onClose        | () => void                | —       | |
 * | loading        | boolean                   | false   | |
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip } from '../ui';
import { spacing } from '../../theme';
import { BottomSheet } from './BottomSheet';
import { readyTimeOptions } from './orderActions';

export interface ReadyTimeSheetProps {
  visible: boolean;
  orderNumber: string;
  defaultMinutes?: number;
  onAccept: (minutes: number) => void;
  onClose: () => void;
  loading?: boolean;
}

const FALLBACK_MINUTES = 20;

export function ReadyTimeSheet({
  visible,
  orderNumber,
  defaultMinutes,
  onAccept,
  onClose,
  loading = false,
}: ReadyTimeSheetProps) {
  const usual = defaultMinutes ?? FALLBACK_MINUTES;
  const options = readyTimeOptions(usual);
  const [minutes, setMinutes] = useState(usual);
  const [prevOpen, setPrevOpen] = useState({ visible, usual });

  // Each time the sheet opens, start from the usual time again.
  if (prevOpen.visible !== visible || prevOpen.usual !== usual) {
    setPrevOpen({ visible, usual });
    if (visible) setMinutes(usual);
  }

  return (
    <BottomSheet
      visible={visible}
      title={`Accept ${orderNumber}`}
      message="When will it be ready? The customer sees this time."
      onClose={onClose}
      busy={loading}
      testID="ready-time-sheet"
    >
      <View style={styles.chips} accessibilityRole="radiogroup">
        {options.map((m) => (
          <Chip
            key={m}
            label={m === usual ? `${m} min · usual` : `${m} min`}
            selected={m === minutes}
            onPress={() => setMinutes(m)}
            accessibilityLabel={`Ready in ${m} minutes`}
            testID={`ready-time-${m}`}
          />
        ))}
      </View>
      <View style={styles.buttons}>
        <Button
          title={`Accept · ready in ${minutes} min`}
          onPress={() => onAccept(minutes)}
          loading={loading}
          testID="ready-time-accept"
        />
        <Button title="Cancel" variant="ghost" onPress={onClose} disabled={loading} fullWidth />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  buttons: { gap: spacing.xs },
});
