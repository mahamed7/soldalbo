import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { barHeights, dayLabel, longDayLabel, SalesChart } from '../SalesChart';

jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

const dates = ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08'];
const zeros = dates.map((date) => ({ date, orders: 0, revenueCents: 0 }));

describe('SalesChart', () => {
  it('zero data: small stub bars, $0.00 total and a "no sales" message', async () => {
    expect(barHeights(zeros, 140)).toEqual([4, 4, 4, 4, 4, 4, 4]);
    await render(<SalesChart days={zeros} />);
    expect(screen.getByTestId('sales-chart-total')).toHaveTextContent('$0.00');
    expect(screen.getByTestId('sales-chart-empty')).toHaveTextContent('No sales in the last 7 days yet.');
  });

  it('scales bars to the best day', () => {
    const days = zeros.map((d, i) => ({ ...d, revenueCents: i === 6 ? 2000 : i === 5 ? 1000 : 0 }));
    const h = barHeights(days, 100);
    expect(h[6]).toBe(100);
    expect(h[5]).toBe(50);
    expect(h[0]).toBe(4);
  });

  it('labels days from YYYY-MM-DD without time-zone drift', () => {
    expect(dayLabel('2026-12-08')).toBe('Tue');
    expect(longDayLabel('2026-12-06')).toBe('Sun 6 Dec');
  });

  it('shows today by default and the tapped day after a tap', async () => {
    const days = zeros.map((d, i) => ({ ...d, orders: i, revenueCents: i * 100 }));
    const user = userEvent.setup();
    await render(<SalesChart days={days} />);
    expect(screen.getByTestId('sales-chart-detail')).toHaveTextContent('Tue 8 Dec · 6 orders · $6.00');
    await user.press(screen.getByTestId('sales-chart-bar-1'));
    expect(screen.getByTestId('sales-chart-detail')).toHaveTextContent('Thu 3 Dec · 1 order · $1.00');
  });
});
