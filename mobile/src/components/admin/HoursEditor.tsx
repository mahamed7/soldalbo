/**
 * HoursEditor — A10 opening hours: 7 rows (Monday first), each with an Open switch and 24-hour
 * "Opens" / "Closes" fields. A closing time earlier than the opening time means the restaurant
 * closes after midnight (allowed, shown as a note). Same open and close = open 24 hours.
 *
 * | Prop     | Type                                  | Default | Notes |
 * |----------|---------------------------------------|---------|-------|
 * | value    | OpeningHourInput[]                    | —       | 7 entries, day 0 = Sunday … 6 = Saturday (server format). |
 * | onChange | (next: OpeningHourInput[]) => void    | —       | |
 * | errors   | HoursErrors                           | —       | { [day]: { open?, close? } } from validateHours() or the server. |
 * | disabled | boolean                               | false   | |
 * | testID   | string                                | 'hours' | Fields get `${testID}-${day}-open` / `-close`, switch `${testID}-${day}-switch`. |
 *
 * No time-picker package is installed, so times are typed as HH:mm ("8:00" and "0800" are
 * tidied to "08:00" when the field loses focus).
 */
import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors, layout, spacing, typography } from '../../theme';
import { TextField } from '../ui';

export interface OpeningHourInput {
  day: number;
  open: string;
  close: string;
  closed: boolean;
}

export type HoursErrors = Partial<Record<number, { open?: string; close?: string }>>;

export interface HoursEditorProps {
  value: OpeningHourInput[];
  onChange: (next: OpeningHourInput[]) => void;
  errors?: HoursErrors;
  disabled?: boolean;
  testID?: string;
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Display order: Monday … Sunday. */
const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isValidTime = (v: string) => HHMM.test(v);

/** "8:00" / "800" / "0800" / "08.00" → "08:00"; anything else is returned unchanged. */
export function tidyTime(input: string): string {
  const m = /^(\d{1,2})[:.]?(\d{2})$/.exec(input.trim());
  if (!m) return input.trim();
  const out = `${m[1].padStart(2, '0')}:${m[2]}`;
  return isValidTime(out) ? out : input.trim();
}

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** True when the closing time falls after midnight (close earlier than open). */
export const closesAfterMidnight = (h: Pick<OpeningHourInput, 'open' | 'close'>) =>
  isValidTime(h.open) && isValidTime(h.close) && toMinutes(h.close) < toMinutes(h.open);

/** Always 7 entries (day 0–6), filling missing days as closed, sorted by day. */
export function normalizeHours(
  list: { day: number; open?: string; close?: string; closed?: boolean }[] | undefined,
): OpeningHourInput[] {
  return [0, 1, 2, 3, 4, 5, 6].map((day) => {
    const h = list?.find((x) => x.day === day);
    return {
      day,
      open: h?.open ?? '08:00',
      close: h?.close ?? '22:00',
      closed: h ? Boolean(h.closed) : true,
    };
  });
}

/** Field errors for open days with a missing or malformed time. Empty object = valid. */
export function validateHours(list: OpeningHourInput[]): HoursErrors {
  const errors: HoursErrors = {};
  for (const h of list) {
    if (h.closed) continue;
    const e: { open?: string; close?: string } = {};
    if (!isValidTime(h.open)) e.open = 'Use HH:mm, e.g. 08:00';
    if (!isValidTime(h.close)) e.close = 'Use HH:mm, e.g. 22:00';
    if (e.open || e.close) errors[h.day] = e;
  }
  return errors;
}

export function HoursEditor({ value, onChange, errors, disabled = false, testID = 'hours' }: HoursEditorProps) {
  const hours = normalizeHours(value);
  const update = (day: number, patch: Partial<OpeningHourInput>) =>
    onChange(hours.map((h) => (h.day === day ? { ...h, ...patch } : h)));

  return (
    <View style={styles.wrap} testID={testID}>
      {DISPLAY_ORDER.map((day) => {
        const h = hours[day];
        const e = errors?.[day];
        const name = DAY_NAMES[day];
        return (
          <View key={day} style={styles.day}>
            <View style={styles.head}>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.state}>{h.closed ? 'Closed' : 'Open'}</Text>
              <Switch
                value={!h.closed}
                onValueChange={(open) => update(day, { closed: !open })}
                disabled={disabled}
                trackColor={{ false: colors.border, true: colors.success }}
                thumbColor={colors.white}
                accessibilityLabel={`Open on ${name}`}
                style={styles.switch}
                testID={`${testID}-${day}-switch`}
              />
            </View>
            {!h.closed ? (
              <>
                <View style={styles.times}>
                  <TextField
                    label="Opens"
                    value={h.open}
                    onChangeText={(t) => update(day, { open: t })}
                    onBlur={() => update(day, { open: tidyTime(h.open) })}
                    placeholder="08:00"
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                    error={e?.open}
                    disabled={disabled}
                    accessibilityLabel={`${name} opening time`}
                    containerStyle={styles.time}
                    testID={`${testID}-${day}-open`}
                  />
                  <TextField
                    label="Closes"
                    value={h.close}
                    onChangeText={(t) => update(day, { close: t })}
                    onBlur={() => update(day, { close: tidyTime(h.close) })}
                    placeholder="22:00"
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                    error={e?.close}
                    disabled={disabled}
                    accessibilityLabel={`${name} closing time`}
                    containerStyle={styles.time}
                    testID={`${testID}-${day}-close`}
                  />
                </View>
                {closesAfterMidnight(h) ? (
                  <Text style={styles.note}>Closes after midnight (next day)</Text>
                ) : isValidTime(h.open) && h.open === h.close ? (
                  <Text style={styles.note}>Open 24 hours</Text>
                ) : null}
              </>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  day: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: layout.minTouch },
  name: { ...typography.bodyMedium, color: colors.charcoal, flex: 1 },
  state: { ...typography.caption, color: colors.textSecondary },
  switch: { minHeight: layout.minTouch },
  times: { flexDirection: 'row', gap: spacing.sm },
  time: { flex: 1 },
  note: { ...typography.caption, color: colors.infoText },
});
