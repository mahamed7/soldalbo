import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { adminOrdersApi } from '../../../api/adminOrders';
import type { Order } from '../../../types/api';
import { makeOrder } from '../../../components/admin/__fixtures__/orders';
import { adminKeys } from '../keys';
import { useOrderActions, usePendingOrdersCount } from '../useAdminOrders';

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useFocusEffect: jest.fn(),
}));

jest.mock('../../../api/adminOrders', () => ({
  adminOrdersApi: {
    list: jest.fn(),
    accept: jest.fn(),
    reject: jest.fn(),
    updateStatus: jest.fn(),
  },
}));

const api = adminOrdersApi as unknown as {
  list: jest.Mock<(params: { status?: string; limit?: number }) => Promise<{ orders: Order[]; counts: Record<string, number> }>>;
  accept: jest.Mock<(id: string, minutes?: number) => Promise<Order>>;
  reject: jest.Mock<(id: string, reason: string) => Promise<Order>>;
  updateStatus: jest.Mock<
    (id: string, body: { status: 'preparing' | 'completed'; confirmCashReceived?: boolean }) => Promise<Order>
  >;
};

function setup(order: Order) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: 0, gcTime: Infinity } },
  });
  client.setQueryData(adminKeys.order(order.id), order);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('restaurant-admin order mutations', () => {
  it('accepts an order through the API, updates its detail, and invalidates affected admin data', async () => {
    const pending = makeOrder();
    const accepted = makeOrder({ status: 'accepted', estimatedReadyAt: '2026-12-15T12:30:00.000Z' });
    const { client, wrapper } = setup(pending);
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    api.accept.mockResolvedValueOnce(accepted);
    const { result } = await renderHook(() => useOrderActions(pending.id), { wrapper });

    await act(async () => {
      await result.current.accept.mutateAsync(30);
    });

    await waitFor(() => expect(result.current.accept.isSuccess).toBe(true));
    expect(api.accept).toHaveBeenCalledWith(pending.id, 30);
    expect(client.getQueryData(adminKeys.order(pending.id))).toEqual(accepted);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: adminKeys.orders() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: adminKeys.payments() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: adminKeys.dashboard() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: adminKeys.customers() });
  });

  it('applies cash completion only with the explicit cash-received flag', async () => {
    const ready = makeOrder({ status: 'ready_for_pickup', paymentMethod: 'cash' });
    const completed = makeOrder({ status: 'completed', paymentMethod: 'cash', paymentStatus: 'confirmed' });
    completed.payment.method = 'cash';
    completed.payment.status = 'confirmed';
    const { client, wrapper } = setup(ready);
    api.updateStatus.mockResolvedValueOnce(completed);
    const { result } = await renderHook(() => useOrderActions(ready.id), { wrapper });

    await act(async () => {
      await result.current.updateStatus.mutateAsync({ status: 'completed', confirmCashReceived: true });
    });

    expect(api.updateStatus).toHaveBeenCalledWith(ready.id, {
      status: 'completed',
      confirmCashReceived: true,
    });
    expect(client.getQueryData(adminKeys.order(ready.id))).toEqual(completed);
  });

  it('invalidates order and dashboard caches when pending count rises', async () => {
    const { client, wrapper } = setup(makeOrder());
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    const counts = (pending: number) => ({
      orders: [],
      counts: { pending, accepted: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0 },
    });
    api.list.mockResolvedValueOnce(counts(0)).mockResolvedValueOnce(counts(1));

    const { result } = await renderHook(() => usePendingOrdersCount(), { wrapper });
    await waitFor(() => expect(result.current.data).toBe(0));
    expect(invalidate).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.refetch();
    });

    await waitFor(() => expect(result.current.data).toBe(1));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: adminKeys.orders() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: adminKeys.dashboard() });
  });
});
