/**
 * StatCard — dashboard figure: icon in a soft circle, value (h1), label (caption), optional note
 * (UI_UX_GUIDE §5). Use two per row.
 *
 * | Prop      | Type        | Default        | Notes |
 * |-----------|-------------|----------------|-------|
 * | icon      | IconName    | —              | |
 * | value     | string      | —              | Already formatted ("18", "$214.50"). |
 * | label     | string      | —              | "Today's orders". |
 * | note      | string      | —              | Small line under the label ("Needs action"). |
 * | quietNote | boolean     | false          | Grey note instead of the tone colour. |
 * | tone      | 'primary' \| 'success' \| 'warning' \| 'info' \| 'error' | 'primary' | Icon circle and note colours. |
 * | onPress   | () => void  | —              | Makes the card a button. |
 * | testID    | string      | —              | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography, type ColorName } from '../../theme';
import { Card, type IconName } from '../ui';

type Tone = 'primary' | 'success' | 'warning' | 'info' | 'error';

const TONES: Record<Tone, { soft: ColorName; icon: ColorName; text: ColorName }> = {
  primary: { soft: 'primarySoft', icon: 'primary', text: 'primaryText' },
  success: { soft: 'successSoft', icon: 'success', text: 'successText' },
  warning: { soft: 'warningSoft', icon: 'warning', text: 'warningText' },
  info: { soft: 'infoSoft', icon: 'info', text: 'infoText' },
  error: { soft: 'errorSoft', icon: 'error', text: 'errorText' },
};

export interface StatCardProps {
  icon: IconName;
  value: string;
  label: string;
  note?: string;
  /** Grey note instead of the tone colour (information, not a call to action). */
  quietNote?: boolean;
  tone?: Tone;
  onPress?: () => void;
  testID?: string;
}

export function StatCard({ icon, value, label, note, quietNote = false, tone = 'primary', onPress, testID }: StatCardProps) {
  const t = TONES[tone];
  return (
    <Card
      onPress={onPress}
      padding={spacing.sm}
      style={styles.card}
      accessibilityLabel={`${label}: ${value}${note ? `. ${note}` : ''}`}
      testID={testID}
    >
      <View style={[styles.circle, { backgroundColor: colors[t.soft] }]}>
        <Ionicons name={icon} size={20} color={colors[t.icon]} />
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
      {/* Always takes one line, so cards with and without a note have the same height. */}
      <Text style={[styles.note, { color: quietNote ? colors.textSecondary : colors[t.text] }]} numberOfLines={2}>
        {note ?? ' '}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  value: { ...typography.h1, color: colors.charcoal },
  label: { ...typography.caption, color: colors.textSecondary },
  note: { ...typography.label },
});
