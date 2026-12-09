/**
 * SectionHeader — section title (h2) with an optional "See all" link on the right.
 *
 * | Prop        | Type                 | Default    | Notes |
 * |-------------|----------------------|------------|-------|
 * | title       | string               | —          | |
 * | actionLabel | string               | 'See all'  | Only shown when `onAction` is set. |
 * | onAction    | () => void           | —          | |
 * | style       | StyleProp<ViewStyle> | —          | |
 */
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography } from '../../theme';
import { TextLink } from './TextLink';

export interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({ title, actionLabel = 'See all', onAction, style }: SectionHeaderProps) {
  return (
    <View style={[styles.row, style]}>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={2}>
        {title}
      </Text>
      {onAction ? (
        <TextLink
          label={actionLabel}
          onPress={onAction}
          accessibilityLabel={`${actionLabel}: ${title}`}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 48,
  },
  title: {
    ...typography.h2,
    color: colors.charcoal,
    flexShrink: 1,
  },
});
