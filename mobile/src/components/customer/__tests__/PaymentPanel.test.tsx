import { describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import type { Order } from '../../../types/api';
import { makeOrder } from '../../admin/__fixtures__/orders';
import { PaymentPanel } from '../PaymentPanel';

const mockMutateAsync = jest.fn<(body: { transactionRef: string; payerPhone: string }) => Promise<Order>>();
const mockPay = jest.fn<(body: { payerPhone: string }) => Promise<Order>>();
const mockToastSuccess = jest.fn();
const mockToastError = jest.fn();

jest.mock('../../../hooks/customer/useOrders', () => ({
  useSubmitPaymentReference: () => ({ mutateAsync: mockMutateAsync }),
  usePayInApp: () => ({ mutateAsync: mockPay }),
}));
jest.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { phone: '+252630000001' } }),
}));
jest.mock('../../ui/ToastProvider', () => ({
  useToast: () => ({ success: mockToastSuccess, error: mockToastError }),
}));
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

function renderPaymentPanel(order: Order, onLater?: () => void) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<PaymentPanel order={order} onLater={onLater} />, { wrapper });
}

describe('PaymentPanel', () => {
  it('shows the exact amount and merchant number while waiting for a ZAAD payment', async () => {
    const order = makeOrder();
    order.payment.merchantNumber = 'DEMO-ZAAD-1';
    await renderPaymentPanel(order);

    expect(screen.getByText(/Send \$12\.50 via ZAAD/)).toBeOnTheScreen();
    expect(screen.getByText('DEMO-ZAAD-1')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Submit payment reference' })).toBeOnTheScreen();
  });

  it('shows a rejected payment reason and lets the customer resubmit a reference', async () => {
    const order = makeOrder({ paymentStatus: 'rejected' });
    order.payment.status = 'rejected';
    order.payment.rejectionReason = 'Reference not found';
    await renderPaymentPanel(order);

    expect(screen.getAllByText('Payment rejected').length).toBeGreaterThan(0);
    expect(screen.getByText(/Reference not found/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Submit payment reference' })).toBeOnTheScreen();
  });

  it('shows pending cash instructions without the wallet-reference form', async () => {
    const order = makeOrder({ paymentMethod: 'cash', paymentStatus: 'pending' });
    order.payment.method = 'cash';
    order.payment.status = 'pending';
    await renderPaymentPanel(order);

    expect(screen.getByText(/Pay \$12\.50 in cash on delivery/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Submit payment reference' })).toBeNull();
  });

  it('submits a normalized transaction reference and payer phone', async () => {
    const order = makeOrder();
    const updated = makeOrder({ paymentStatus: 'submitted' });
    mockMutateAsync.mockResolvedValueOnce(updated);
    await renderPaymentPanel(order);

    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Transaction reference'), 'zd8842001');
    await user.press(screen.getByRole('button', { name: 'Submit payment reference' }));

    await waitFor(() =>
      expect(mockMutateAsync).toHaveBeenCalledWith({
        transactionRef: 'ZD8842001',
        payerPhone: '+252630000001',
      }),
    );
    expect(mockToastSuccess).toHaveBeenCalledWith('Reference sent. The restaurant will verify it.');
  });

  it('pays in the app with only a wallet number', async () => {
    const order = makeOrder();
    order.payment.payInApp = true;
    mockPay.mockResolvedValueOnce(order);
    await renderPaymentPanel(order);

    expect(screen.queryByLabelText('Transaction reference')).toBeNull();
    await userEvent.setup().press(screen.getByRole('button', { name: 'Pay $12.50 with ZAAD' }));
    await waitFor(() => expect(mockPay).toHaveBeenCalledWith({ payerPhone: '+252630000001' }));
  });

  it('never says paid, and offers no second payment, while one is being approved or checked', async () => {
    for (const status of ['processing', 'submitted'] as const) {
      const order = makeOrder({ paymentStatus: status });
      Object.assign(order.payment, { status, payInApp: true });
      const view = await renderPaymentPanel(order);
      expect(screen.getByText(/don't pay again/)).toBeOnTheScreen();
      expect(screen.queryByText('Paid')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
      await view.unmount();
    }
  });
});
