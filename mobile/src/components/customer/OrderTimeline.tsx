/**
 * OrderTimeline — vertical stepper built from `statusHistory` (UI_UX_GUIDE §5, C12):
 * Placed → Accepted → Preparing → Ready for pickup / Out for delivery → Completed.
 * Done steps: green circle + check. Current: orange ring. Upcoming: grey outline, "Waiting".
 * Rejected/cancelled orders stop with a red ✕ step and the reason.
 *
 * | Prop  | Type  | Default | Notes |
 * |-------|-------|---------|-------|
 * | order | Pick<Order, 'status' \| 'statusHistory' \| 'fulfillmentType' \| 'rejectionReason' \| 'cancellationReason' \| 'createdAt'> | — | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';
import type { OrderStatus } from '../../constants/orderStatus';
import { colors, fonts, spacing, typography } from '../../theme';
import type { Order } from '../../types/api';
import { formatTime } from '../../utils/formatDate';
import { TIMELINE_TITLE, timelineStatuses } from './display';

type StepState = 'done' | 'current' | 'upcoming' | 'failed';

export interface TimelineStep {
  status: OrderStatus;
  title: string;
  state: StepState;
  subtitle: string;
}

export type TimelineOrder = Pick<
  Order,
  'status' | 'statusHistory' | 'fulfillmentType' | 'rejectionReason' | 'cancellationReason' | 'createdAt'
>;

/** Pure: the rows to draw. Exported for tests. */
export function buildTimeline(order: TimelineOrder): TimelineStep[] {
  const history = order.statusHistory ?? [];
  const entry = (s: OrderStatus) => history.find((h) => h.status === s);
  const subtitleFor = (s: OrderStatus, fallback?: string) => {
    const h = entry(s);
    const at = h?.at ?? (s === 'pending' ? order.createdAt : undefined);
    if (!at) return fallback ?? '';
    return h?.note ? `${formatTime(at)} · ${h.note}` : formatTime(at);
  };

  const steps = timelineStatuses(order.fulfillmentType);

  if (order.status === 'rejected' || order.status === 'cancelled') {
    // Show what happened before it stopped, then the red step.
    const reached = steps.filter((s) => s === 'pending' || entry(s));
    const reason =
      order.status === 'rejected' ? order.rejectionReason : order.cancellationReason;
    const stop = entry(order.status);
    const stopSubtitle = [stop ? formatTime(stop.at) : '', reason ?? ''].filter(Boolean).join(' · ');
    return [
      ...reached.map((s) => ({ status: s, title: TIMELINE_TITLE[s], state: 'done' as const, subtitle: subtitleFor(s) })),
      { status: order.status, title: TIMELINE_TITLE[order.status], state: 'failed', subtitle: stopSubtitle },
    ];
  }

  let current = steps.indexOf(order.status);
  // A delivery order marked "ready" by the restaurant sits on the 4th step.
  if (current < 0 && order.status === 'ready_for_pickup') current = 3;
  if (current < 0) current = 0;

  return steps.map((s, i) => {
    const title = i === 3 && order.status === 'ready_for_pickup' ? TIMELINE_TITLE.ready_for_pickup : TIMELINE_TITLE[s];
    let state: StepState = i < current ? 'done' : i === current ? 'current' : 'upcoming';
    if (order.status === 'completed' && i === current) state = 'done';
    const key = i === current ? order.status : s;
    return {
      status: s,
      title,
      state,
      subtitle: state === 'upcoming' ? 'Waiting' : subtitleFor(key),
    };
  });
}

const DOT = 24;

function Indicator({ state }: { state: StepState }) {
  if (state === 'done') {
    return (
      <View style={[styles.dot, styles.dotDone]}>
        <Ionicons name="checkmark" size={16} color={colors.white} />
      </View>
    );
  }
  if (state === 'failed') {
    return (
      <View style={[styles.dot, styles.dotFailed]}>
        <Ionicons name="close" size={16} color={colors.white} />
      </View>
    );
  }
  if (state === 'current') {
    return (
      <View style={[styles.dot, styles.dotCurrent]}>
        <View style={styles.inner} />
      </View>
    );
  }
  return <View style={[styles.dot, styles.dotUpcoming]} />;
}

const STATE_A11Y: Record<StepState, string> = {
  done: 'done',
  current: 'in progress',
  upcoming: 'waiting',
  failed: 'stopped',
};

export function OrderTimeline({ order }: { order: TimelineOrder }) {
  const steps = buildTimeline(order);
  return (
    <View accessibilityRole="list" accessibilityLabel="Order progress">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        const nextDone = !last && (steps[i + 1].state === 'done' || steps[i + 1].state === 'current' || steps[i + 1].state === 'failed');
        return (
          <View
            key={`${step.status}-${i}`}
            style={styles.row}
            accessible
            accessibilityLabel={`${step.title}, ${STATE_A11Y[step.state]}${step.subtitle && step.state !== 'upcoming' ? `, ${step.subtitle}` : ''}`}
          >
            <View style={styles.rail}>
              <Indicator state={step.state} />
              {!last ? <View style={[styles.line, nextDone && step.state === 'done' && styles.lineDone]} /> : null}
            </View>
            <View style={[styles.text, !last && styles.textGap]}>
              <Text
                style={[
                  styles.title,
                  step.state === 'current' && styles.titleCurrent,
                  step.state === 'upcoming' && styles.titleUpcoming,
                  step.state === 'failed' && styles.titleFailed,
                ]}
              >
                {step.title}
              </Text>
              {step.subtitle ? (
                <Text style={[styles.subtitle, step.state === 'upcoming' && styles.subtitleUpcoming]}>
                  {step.subtitle}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  rail: { alignItems: 'center', width: DOT },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.success },
  dotFailed: { backgroundColor: colors.error },
  dotCurrent: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.surface },
  inner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  dotUpcoming: { borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  line: { flex: 1, width: 2, minHeight: spacing.md, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.success },
  text: { flex: 1, paddingTop: 1 },
  textGap: { paddingBottom: spacing.md },
  title: { ...typography.bodyMedium, color: colors.charcoal },
  titleCurrent: { fontFamily: fonts.semibold },
  titleUpcoming: { color: colors.textMuted },
  titleFailed: { color: colors.errorText, fontFamily: fonts.semibold },
  subtitle: { ...typography.caption, color: colors.textSecondary },
  subtitleUpcoming: { color: colors.textMuted },
});
