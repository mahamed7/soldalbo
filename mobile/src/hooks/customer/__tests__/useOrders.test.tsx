import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ordersApi } from '../../../api/orders';
import type { Order } from '../../../types/api';
import { makeOrder } from '../../../components/admin/__fixtures__/orders';
import { customerKeys } from '../keys';
import { useCancelOrder, useRateOrder, useSubmitPaymentReference } from '../useOrders';

jest.mock('../../../api/orders', () => ({
  ordersApi: {
    cancel: jest.fn(),
    rate: jest.fn(),
    submitPaymentReference: jest.fn(),
  },
}));

const api = ordersApi as unknown as {
  cancel: jest.Mock<(id: string, reason?: string) => Promise<Order>>;
  rate: jest.Mock<(id: string, rating: number) => Promise<Order>>;
  submitPaymentReference: jest.Mock<(
    id: string,
    body: { transactionRef: string; payerPhone: string },
  ) => Promise<Order>>;
};

function setup(order: Order) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: 0, gcTime: Infinity } },
  });
  client.setQueryData(customerKeys.order(order.id), order);
  client.setQueryData(customerKeys.orderList('active'), { pages: [{ data: [order] }] });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('customer order mutations', () => {
  it('cancels through the API, updates the tracked order, and refreshes order lists', async () => {
    const pending = makeOrder();
    const cancelled = makeOrder({ status: 'cancelled', cancellationReason: 'Ordered by mistake' });
    const { client, wrapper } = setup(pending);
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    api.cancel.mockResolvedValueOnce(cancelled);
    const { result } = await renderHook(() => useCancelOrder(pending.id), { wrapper });

    await act(async () => {
      await result.current.mutateAsync('Ordered by mistake');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(api.cancel).toHaveBeenCalledWith(pending.id, 'Ordered by mistake');
    expect(client.getQueryData(customerKeys.order(pending.id))).toEqual(cancelled);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['orders', 'list'] });
  });

  it('updates tracked payment and rating state after successful customer requests', async () => {
    const pending = makeOrder();
    const submitted = makeOrder({ paymentStatus: 'submitted' });
    submitted.payment.status = 'submitted';
    const rated = makeOrder({ status: 'completed', rating: 5 });
    const { client, wrapper } = setup(pending);
    api.submitPaymentReference.mockResolvedValueOnce(submitted);
    api.rate.mockResolvedValueOnce(rated);

    const reference = await renderHook(() => useSubmitPaymentReference(pending.id), { wrapper });
    await act(async () => {
      await reference.result.current.mutateAsync({ transactionRef: 'ZD8842001', payerPhone: '+252630000001' });
    });
    expect(client.getQueryData(customerKeys.order(pending.id))).toEqual(submitted);
    expect(api.submitPaymentReference).toHaveBeenCalledWith(pending.id, {
      transactionRef: 'ZD8842001',
      payerPhone: '+252630000001',
    });

    const rating = await renderHook(() => useRateOrder(pending.id), { wrapper });
    await act(async () => {
      await rating.result.current.mutateAsync(5);
    });
    expect(client.getQueryData(customerKeys.order(pending.id))).toEqual(rated);
    expect(api.rate).toHaveBeenCalledWith(pending.id, 5);
  });
});
