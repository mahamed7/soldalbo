/**
 * Skeleton & LoadingState — shimmering placeholders shaped like the final layout (UI_UX_GUIDE §5, §9).
 * Never use a bare spinner for lists; buttons use their own `loading` spinner.
 *
 * Skeleton — one grey block that pulses.
 * | Prop   | Type                   | Default    | Notes |
 * |--------|------------------------|------------|-------|
 * | width  | DimensionValue         | '100%'     | |
 * | height | number                 | 16         | Ignored when aspectRatio is set. |
 * | aspectRatio | number            | —          | e.g. 16 / 9 for a cover image placeholder. |
 * | radius | number                 | radius.sm  | Use radius.pill for circles/pills. |
 * | style  | StyleProp<ViewStyle>   | —          | |
 *
 * LoadingState — ready-made skeleton layouts for whole screens or sections.
 * | Prop    | Type                                   | Default | Notes |
 * |---------|----------------------------------------|---------|-------|
 * | variant | 'list' \| 'card' \| 'detail'           | 'list'  | list = rows with a 56 thumbnail (orders, menu rows); card = 16:9 image cards (restaurants); detail = hero + text blocks. |
 * | count   | number                                 | 4       | Rows/cards to draw (list/card). |
 * | label   | string                                 | 'Loading' | Screen-reader text. |
 * | style   | StyleProp<ViewStyle>                   | —       | |
 *
 * Build custom skeletons from <Skeleton> blocks inside a <SkeletonGroup> (one shared pulse).
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, layout, radius as radii, spacing } from '../../theme';
import { Card } from './Card';

const PulseContext = createContext<Animated.Value | null>(null);

function usePulse() {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled || reduce) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(value, { toValue: 1, duration: 700, useNativeDriver: true }),
            Animated.timing(value, { toValue: 0, duration: 700, useNativeDriver: true }),
          ]),
        );
        loop.start();
      });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [value]);
  return value;
}

/** Shares one pulse animation between all Skeletons inside it. */
export function SkeletonGroup({
  children,
  label = 'Loading',
  style,
}: {
  children: ReactNode;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const pulse = usePulse();
  return (
    <PulseContext.Provider value={pulse}>
      <View
        style={style}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityState={{ busy: true }}
      >
        {children}
      </View>
    </PulseContext.Provider>
  );
}

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  aspectRatio?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

function SkeletonBlock({
  width = '100%',
  height = 16,
  aspectRatio,
  radius = radii.sm,
  style,
  pulse,
}: SkeletonProps & { pulse: Animated.Value }) {
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] });
  const size = aspectRatio ? { width, aspectRatio } : { width, height };
  return (
    <Animated.View
      style={[size, { borderRadius: radius, backgroundColor: colors.border, opacity }, style]}
    />
  );
}

function StandaloneSkeleton(props: SkeletonProps) {
  const pulse = usePulse();
  return <SkeletonBlock {...props} pulse={pulse} />;
}

export function Skeleton(props: SkeletonProps) {
  const pulse = useContext(PulseContext);
  return pulse ? <SkeletonBlock {...props} pulse={pulse} /> : <StandaloneSkeleton {...props} />;
}

export interface LoadingStateProps {
  variant?: 'list' | 'card' | 'detail';
  count?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

function ListRow() {
  return (
    <Card style={styles.row}>
      <Skeleton width={56} height={56} radius={radii.md} />
      <View style={styles.rowText}>
        <Skeleton width="70%" height={16} />
        <Skeleton width="45%" height={12} />
        <Skeleton width="30%" height={14} />
      </View>
    </Card>
  );
}

function ImageCard() {
  return (
    <Card padding={0} style={styles.imageCard}>
      <Skeleton aspectRatio={16 / 9} radius={0} />
      <View style={styles.cardBody}>
        <Skeleton width="60%" height={18} />
        <Skeleton width="40%" height={12} />
        <Skeleton width="75%" height={12} />
      </View>
    </Card>
  );
}

function Detail() {
  return (
    <View style={styles.detail}>
      <Skeleton aspectRatio={16 / 9} radius={radii.xl} />
      <Skeleton width="65%" height={24} />
      <Skeleton width="40%" height={14} />
      <Skeleton height={12} />
      <Skeleton width="90%" height={12} />
      <Skeleton width="80%" height={12} />
      <Skeleton height={96} radius={radii.lg} style={styles.detailBlock} />
    </View>
  );
}

export function LoadingState({ variant = 'list', count = 4, label = 'Loading', style }: LoadingStateProps) {
  const items = Array.from({ length: count }, (_, i) => i);
  return (
    <SkeletonGroup label={label} style={[styles.group, style]}>
      {variant === 'detail'
        ? <Detail />
        : items.map((i) => (variant === 'card' ? <ImageCard key={i} /> : <ListRow key={i} />))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  group: { gap: layout.cardGap },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowText: { flex: 1, gap: spacing.xs },
  imageCard: { overflow: 'hidden' },
  cardBody: { padding: spacing.md, gap: spacing.xs },
  detail: { gap: spacing.sm },
  detailBlock: { marginTop: spacing.sm },
});
