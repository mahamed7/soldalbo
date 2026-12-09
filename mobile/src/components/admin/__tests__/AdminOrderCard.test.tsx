import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { AdminOrderCard } from '../AdminOrderCard';
import { makeOrder } from '../__fixtures__/orders';

jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

const NOW = Date.parse('2026-12-08T10:04:00.000Z');

describe('AdminOrderCard', () => {
  it('shows number, elapsed time, customer, items summary, total and badges', async () => {
    await render(<AdminOrderCard order={makeOrder()} now={NOW} />);
    expect(screen.getByText('SD-261206-0042')).toBeOnTheScreen();
    expect(screen.getByText('4 min ago')).toBeOnTheScreen();
    expect(screen.getByText('Amina Yusuf')).toBeOnTheScreen();
    expect(screen.getByText('2× Bariis iskukaris, 1× Fresh mango juice')).toBeOnTheScreen();
    expect(screen.getByText('Delivery · Sheikh Osman')).toBeOnTheScreen();
    expect(screen.getByText('$12.50')).toBeOnTheScreen();
    expect(screen.getByText('Pending')).toBeOnTheScreen();
    // Never "Paid" for an unconfirmed payment.
    expect(screen.queryByText('Paid')).toBeNull();
  });

  it('pending cards have inline Reject / Accept that call their handlers', async () => {
    const onAccept = jest.fn();
    const onReject = jest.fn();
    const user = userEvent.setup();
    await render(
      <AdminOrderCard order={makeOrder()} now={NOW} onAccept={onAccept} onReject={onReject} />,
    );
    await user.press(screen.getByRole('button', { name: 'Accept order SD-261206-0042' }));
    await user.press(screen.getByRole('button', { name: 'Reject order SD-261206-0042' }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it('non-pending cards never show Accept / Reject', async () => {
    await render(
      <AdminOrderCard
        order={makeOrder({ status: 'preparing' })}
        now={NOW}
        onAccept={() => {}}
        onReject={() => {}}
      />,
    );
    expect(screen.queryByText('Accept')).toBeNull();
    expect(screen.queryByText('Reject')).toBeNull();
  });

  it('shows "Paid" only for a confirmed payment', async () => {
    const order = makeOrder({ status: 'completed', paymentStatus: 'confirmed' });
    order.payment.status = 'confirmed';
    await render(<AdminOrderCard order={order} now={NOW} />);
    expect(screen.getByText('Paid')).toBeOnTheScreen();
  });

  it('pickup orders say Pickup', async () => {
    await render(
      <AdminOrderCard order={makeOrder({ fulfillmentType: 'pickup', deliveryAddress: undefined })} now={NOW} />,
    );
    expect(screen.getByText('Pickup')).toBeOnTheScreen();
  });
});
