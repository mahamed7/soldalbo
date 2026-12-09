import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { OrderActionBar } from '../OrderActionBar';
import { makeOrder } from '../__fixtures__/orders';

jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

describe('OrderActionBar', () => {
  it('pending: shows Reject and Accept only, and reports which was pressed', async () => {
    const onAction = jest.fn();
    const user = userEvent.setup();
    await render(<OrderActionBar order={makeOrder()} onAction={onAction} onCancel={() => {}} />);

    expect(screen.getByRole('button', { name: 'Accept' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mark completed' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Accept' }));
    expect(onAction).toHaveBeenCalledWith('accept');
    await user.press(screen.getByRole('button', { name: 'Reject' }));
    expect(onAction).toHaveBeenCalledWith('reject');
  });

  it('preparing pickup order: Ready for pickup + Cancel order, never Out for delivery', async () => {
    const onCancel = jest.fn();
    const user = userEvent.setup();
    await render(
      <OrderActionBar
        order={makeOrder({ status: 'preparing', fulfillmentType: 'pickup' })}
        onAction={() => {}}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole('button', { name: 'Ready for pickup' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Out for delivery' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Cancel order' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('out for delivery with an unconfirmed ZAAD payment: Mark completed disabled with a hint', async () => {
    const onAction = jest.fn();
    const user = userEvent.setup();
    const order = makeOrder({ status: 'out_for_delivery', paymentStatus: 'submitted' });
    order.payment.status = 'submitted';
    await render(<OrderActionBar order={order} onAction={onAction} onCancel={() => {}} />);

    const complete = screen.getByRole('button', { name: 'Mark completed' });
    expect(complete).toBeDisabled();
    expect(screen.getByText('Confirm the ZAAD payment first')).toBeOnTheScreen();
    await user.press(complete);
    expect(onAction).not.toHaveBeenCalled();
  });

  it('cash order ready: Mark completed is enabled (the screen then asks "Cash received?")', async () => {
    const onAction = jest.fn();
    const user = userEvent.setup();
    const order = makeOrder({ status: 'ready_for_pickup', fulfillmentType: 'pickup', paymentMethod: 'cash' });
    order.payment = { ...order.payment, method: 'cash', status: 'pending' };
    await render(<OrderActionBar order={order} onAction={onAction} onCancel={() => {}} />);

    const complete = screen.getByRole('button', { name: 'Mark completed' });
    expect(complete).toBeEnabled();
    await user.press(complete);
    expect(onAction).toHaveBeenCalledWith('complete');
  });

  it.each(['completed', 'rejected', 'cancelled'] as const)('%s orders render no actions', async (status) => {
    await render(
      <OrderActionBar order={makeOrder({ status })} onAction={() => {}} onCancel={() => {}} testID="bar" />,
    );
    expect(screen.queryByTestId('bar')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('while one action runs, the others wait', async () => {
    await render(
      <OrderActionBar order={makeOrder()} onAction={() => {}} onCancel={() => {}} busy="accept" />,
    );
    expect(screen.getByRole('button', { name: 'Accept' })).toBeBusy();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
  });
});
