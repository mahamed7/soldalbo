import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { ORDER_STATUS_META, type OrderStatus } from '../../../constants/orderStatus';
import { PAYMENT_STATUS_META, type PaymentStatus } from '../../../constants/payment';
import { PaymentBadge, StatusBadge } from '../../ui';
import { OrderStatusBadge } from '../OrderStatusBadge';

// Icons are decorative (same reason as the UI kit tests: expo-font is not resolvable in Jest here).
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

const ORDER_STATUSES = Object.keys(ORDER_STATUS_META) as OrderStatus[];
const PAYMENT_STATUSES = Object.keys(PAYMENT_STATUS_META) as PaymentStatus[];

describe('StatusBadge mapping', () => {
  it.each(ORDER_STATUSES)('shows the label for %s', async (status) => {
    await render(<StatusBadge status={status} />);
    expect(screen.getByText(ORDER_STATUS_META[status].label)).toBeOnTheScreen();
  });

  it('uses the soft fill and strong text colour pair from the constants', async () => {
    await render(<StatusBadge status="completed" testID="badge" />);
    expect(screen.getByTestId('badge')).toHaveStyle({ backgroundColor: '#E8F6EF' });
    expect(screen.getByText('Completed')).toHaveStyle({ color: '#14774A' });
  });
});

describe('OrderStatusBadge (customer wording)', () => {
  it('reads "Waiting for restaurant" while pending', async () => {
    await render(<OrderStatusBadge status="pending" />);
    expect(screen.getByText('Waiting for restaurant')).toBeOnTheScreen();
  });

  it.each(ORDER_STATUSES.filter((s) => s !== 'pending'))('keeps the shared label for %s', async (status) => {
    await render(<OrderStatusBadge status={status} />);
    expect(screen.getByText(ORDER_STATUS_META[status].label)).toBeOnTheScreen();
  });
});

describe('PaymentBadge mapping', () => {
  it.each(PAYMENT_STATUSES)('shows the label for a ZAAD payment that is %s', async (status) => {
    await render(<PaymentBadge status={status} method="zaad" />);
    expect(screen.getByText(PAYMENT_STATUS_META[status].label)).toBeOnTheScreen();
  });

  it('only says "Paid" when the payment is confirmed', async () => {
    for (const status of PAYMENT_STATUSES) {
      const { unmount } = await render(<PaymentBadge status={status} method="edahab" />);
      if (status === 'confirmed') expect(screen.getByText('Paid')).toBeOnTheScreen();
      else expect(screen.queryByText('Paid')).toBeNull();
      await unmount();
    }
  });

  it('shows "Awaiting restaurant verification" once a reference is submitted', async () => {
    await render(<PaymentBadge status="submitted" method="zaad" />);
    expect(screen.getByText('Awaiting restaurant verification')).toBeOnTheScreen();
  });

  it('shows the neutral "Pay on pickup / delivery" for pending cash', async () => {
    await render(<PaymentBadge status="pending" method="cash" testID="badge" />);
    expect(screen.getByText('Pay on pickup / delivery')).toBeOnTheScreen();
    expect(screen.getByTestId('badge')).toHaveStyle({ backgroundColor: '#ECEAE6' });
  });

  it('shows "Paid" for confirmed cash', async () => {
    await render(<PaymentBadge status="confirmed" method="cash" />);
    expect(screen.getByText('Paid')).toBeOnTheScreen();
  });
});
