import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  closesAfterMidnight,
  HoursEditor,
  normalizeHours,
  tidyTime,
  validateHours,
} from '../HoursEditor';

jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

describe('HoursEditor helpers', () => {
  it('tidyTime pads and adds the colon', () => {
    expect(tidyTime('8:00')).toBe('08:00');
    expect(tidyTime('0800')).toBe('08:00');
    expect(tidyTime('800')).toBe('08:00');
    expect(tidyTime('22.30')).toBe('22:30');
    expect(tidyTime('25:00')).toBe('25:00'); // invalid stays as typed so the error shows
  });

  it('closesAfterMidnight when close is earlier than open', () => {
    expect(closesAfterMidnight({ open: '18:00', close: '02:00' })).toBe(true);
    expect(closesAfterMidnight({ open: '08:00', close: '22:00' })).toBe(false);
  });

  it('normalizeHours always gives 7 days, missing days closed', () => {
    const list = normalizeHours([{ day: 1, open: '07:00', close: '23:30', closed: false }]);
    expect(list).toHaveLength(7);
    expect(list[1]).toEqual({ day: 1, open: '07:00', close: '23:30', closed: false });
    expect(list[0].closed).toBe(true);
  });

  it('validateHours flags bad times on open days only', () => {
    const list = normalizeHours([
      { day: 1, open: '7', close: '23:30', closed: false },
      { day: 2, open: 'xx', close: 'yy', closed: true },
    ]);
    expect(validateHours(list)).toEqual({ 1: { open: 'Use HH:mm, e.g. 08:00' } });
  });
});

describe('HoursEditor', () => {
  it('turning a closed day on reports the change and shows a past-midnight note', async () => {
    const onChange = jest.fn();
    const hours = normalizeHours([{ day: 5, open: '18:00', close: '02:00', closed: false }]);
    await render(<HoursEditor value={hours} onChange={onChange} />);

    expect(screen.getByText('Closes after midnight (next day)')).toBeOnTheScreen();
    fireEvent(screen.getByTestId('hours-1-switch'), 'valueChange', true);
    const next = onChange.mock.calls[0][0] as ReturnType<typeof normalizeHours>;
    expect(next[1].closed).toBe(false);
  });
});
