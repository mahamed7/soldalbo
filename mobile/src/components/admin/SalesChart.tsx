/**
 * SalesChart — 7 vertical revenue bars (react-native-svg). Today (the last bar) is `primary`,
 * the others `primarySoft`; tapping a bar selects it and shows its orders and revenue
 * (UI_UX_GUIDE §5). Revenue counts completed orders with a confirmed payment only.
 *
 * | Prop   | Type         | Default | Notes |
 * |--------|--------------|---------|-------|
 * | days   | SalesDay[]   | —       | Oldest first, today last (GET /admin/dashboard salesByDay). |
 * | height | number       | 140     | Bar area height. |
 * | testID | string       | —       | Bars get `${testID}-bar-${index}`. |
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import type { SalesDay } from '../../api/admin';
import { colors, radius, spacing, typography } from '../../theme';
import { formatMoney } from '../../utils/formatMoney';

export interface SalesChartProps {
  days: SalesDay[];
  height?: number;
  testID?: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MIN_BAR = 4;

function parseYmd(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** 'YYYY-MM-DD' → 'Mon'. The date is already the restaurant's local day. */
export function dayLabel(ymd: string) {
  return WEEKDAYS[parseYmd(ymd).getUTCDay()] ?? '';
}

/** 'YYYY-MM-DD' → 'Mon 7 Dec'. */
export function longDayLabel(ymd: string) {
  const d = parseYmd(ymd);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** Bar heights in dp; zero days get a small stub so the chart never looks broken. */
export function barHeights(days: Pick<SalesDay, 'revenueCents'>[], height: number) {
  const max = Math.max(0, ...days.map((d) => d.revenueCents));
  return days.map((d) =>
    max === 0 ? MIN_BAR : Math.max(MIN_BAR, Math.round((d.revenueCents / max) * height)),
  );
}

export function SalesChart({ days, height = 140, testID = 'sales-chart' }: SalesChartProps) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(days.length - 1);
  const total = days.reduce((sum, d) => sum + d.revenueCents, 0);
  const empty = days.every((d) => d.orders === 0 && d.revenueCents === 0);
  const heights = barHeights(days, height);
  const slot = days.length ? width / days.length : 0;
  const barWidth = Math.min(28, slot * 0.55);
  const current = days[Math.min(selected, days.length - 1)];

  return (
    <View style={styles.wrap} testID={testID}>
      <View style={styles.header}>
        <Text style={styles.caption}>Last 7 days</Text>
        <Text style={styles.total} testID={`${testID}-total`}>
          {formatMoney(total)}
        </Text>
      </View>

      <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            <Line x1={0} y1={height - 0.5} x2={width} y2={height - 0.5} stroke={colors.border} strokeWidth={1} />
            {days.map((d, i) => {
              const h = heights[i];
              const isToday = i === days.length - 1;
              const isSelected = i === selected;
              return (
                <Rect
                  key={d.date}
                  x={slot * i + (slot - barWidth) / 2}
                  y={height - h}
                  width={barWidth}
                  height={h}
                  rx={6}
                  fill={isToday || isSelected ? colors.primary : colors.primarySoft}
                  opacity={isSelected || isToday ? 1 : 0.9}
                />
              );
            })}
          </Svg>
        ) : null}
        {/* Touch targets over the bars (full column height, ≥ 48 dp tall). */}
        <View style={StyleSheet.absoluteFill}>
          <View style={styles.hitRow}>
            {days.map((d, i) => (
              <Pressable
                key={d.date}
                style={styles.hit}
                onPress={() => setSelected(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: i === selected }}
                accessibilityLabel={`${longDayLabel(d.date)}: ${d.orders} orders, ${formatMoney(d.revenueCents)} revenue`}
                testID={`${testID}-bar-${i}`}
              />
            ))}
          </View>
        </View>
      </View>

      <View style={styles.labels}>
        {days.map((d, i) => (
          <Text
            key={d.date}
            style={[styles.dayLabel, i === selected && styles.dayLabelSelected]}
            importantForAccessibility="no"
          >
            {i === days.length - 1 ? 'Today' : dayLabel(d.date)}
          </Text>
        ))}
      </View>

      {empty ? (
        <Text style={styles.detail} testID={`${testID}-empty`}>
          No sales in the last 7 days yet.
        </Text>
      ) : current ? (
        <Text style={styles.detail} testID={`${testID}-detail`}>
          {longDayLabel(current.date)} · {current.orders} {current.orders === 1 ? 'order' : 'orders'} ·{' '}
          {formatMoney(current.revenueCents)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  caption: { ...typography.caption, color: colors.textSecondary },
  total: { ...typography.h3, color: colors.charcoal },
  hitRow: { flex: 1, flexDirection: 'row' },
  hit: { flex: 1, minHeight: 48 },
  labels: { flexDirection: 'row' },
  dayLabel: { ...typography.label, flex: 1, textAlign: 'center', color: colors.textSecondary },
  dayLabelSelected: { color: colors.primaryText },
  detail: {
    ...typography.caption,
    color: colors.charcoal,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
