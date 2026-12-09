import { describe, expect, it, jest } from '@jest/globals';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { adminApi } from '../../../api/admin';
import { AppError } from '../../../api/client';
import type { MenuItem } from '../../../types/api';
import { adminKeys, nextPage } from '../keys';
import { moveCategory, useToggleAvailability, withAvailability } from '../useMenu';

jest.mock('../../../api/admin', () => ({
  adminApi: { setMenuItemAvailability: jest.fn(), listMenuItems: jest.fn() },
}));

const api = adminApi as unknown as {
  setMenuItemAvailability: jest.Mock<(id: string, v: boolean) => Promise<MenuItem>>;
  listMenuItems: jest.Mock<() => Promise<MenuItem[]>>;
};

const item = (id: string, isAvailable = true): MenuItem => ({
  id,
  restaurant: 'r1',
  categoryId: 'c1',
  name: id,
  description: '',
  priceCents: 100,
  imageUrl: '',
  isAvailable,
});

function setup(initial: MenuItem[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity }, mutations: { retry: 0, gcTime: Infinity } } });
  qc.setQueryData(adminKeys.menuItems(), initial);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

describe('menu hook helpers', () => {
  it('withAvailability changes one item only', () => {
    const list = [item('a'), item('b')];
    expect(withAvailability(list, 'b', false)?.map((m) => m.isAvailable)).toEqual([true, false]);
    expect(withAvailability(undefined, 'b', false)).toBeUndefined();
  });

  it('moveCategory swaps neighbours and ignores moves past the ends', () => {
    const cats = ['x', 'y', 'z'].map((id, i) => ({ id, name: id, sortOrder: i, itemCount: 0 }));
    expect(moveCategory(cats, 2, -1).map((c) => c.id)).toEqual(['x', 'z', 'y']);
    expect(moveCategory(cats, 0, -1)).toBe(cats);
    expect(moveCategory(cats, 2, 1)).toBe(cats);
  });

  it('nextPage', () => {
    expect(nextPage({ page: 1, totalPages: 3 })).toBe(2);
    expect(nextPage({ page: 3, totalPages: 3 })).toBeUndefined();
    expect(nextPage(undefined)).toBeUndefined();
  });
});

describe('useToggleAvailability', () => {
  it('flips the item at once and keeps it when the server agrees', async () => {
    const { qc, wrapper } = setup([item('a')]);
    api.setMenuItemAvailability.mockResolvedValueOnce(item('a', false));
    api.listMenuItems.mockResolvedValue([item('a', false)]);
    const { result } = await renderHook(() => useToggleAvailability(), { wrapper });

    await act(async () => {
      result.current.mutate({ id: 'a', isAvailable: false });
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(qc.getQueryData<MenuItem[]>(adminKeys.menuItems())?.[0].isAvailable).toBe(false);
    expect(api.setMenuItemAvailability).toHaveBeenCalledWith('a', false);
  });

  it('rolls back when the server refuses', async () => {
    const { qc, wrapper } = setup([item('a', true)]);
    let reject: (e: unknown) => void = () => {};
    api.setMenuItemAvailability.mockReturnValueOnce(
      new Promise<MenuItem>((_res, rej) => {
        reject = rej;
      }),
    );
    api.listMenuItems.mockResolvedValue([item('a', true)]);
    const { result } = await renderHook(() => useToggleAvailability(), { wrapper });

    await act(async () => {
      result.current.mutate({ id: 'a', isAvailable: false });
    });
    // Optimistic: already off while the request runs.
    await waitFor(() =>
      expect(qc.getQueryData<MenuItem[]>(adminKeys.menuItems())?.[0].isAvailable).toBe(false),
    );
    await act(async () => {
      reject(new AppError(500, 'INTERNAL_ERROR', 'Something went wrong'));
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(qc.getQueryData<MenuItem[]>(adminKeys.menuItems())?.[0].isAvailable).toBe(true);
  });
});
