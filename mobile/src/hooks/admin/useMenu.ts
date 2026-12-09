// Menu items and categories (API_DOCUMENTATION §6.4) and image uploads (§6.5).
// The Menu screen loads every item once and filters on the device: menus are small, and one
// cache entry keeps the optimistic availability switch simple.
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminApi,
  type AdminCategory,
  type MenuItemBody,
  type UploadFile,
} from '../../api/admin';
import type { MenuItem } from '../../types/api';
import { adminKeys } from './keys';

export function useMenuItems() {
  return useQuery({ queryKey: adminKeys.menuItems(), queryFn: () => adminApi.listMenuItems() });
}

export function useMenuItem(id: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: adminKeys.menuItem(id),
    queryFn: () => adminApi.getMenuItem(id),
    enabled: Boolean(id),
    // Show the row we already have while the fresh copy loads.
    placeholderData: () =>
      qc.getQueryData<MenuItem[]>(adminKeys.menuItems())?.find((m) => m.id === id),
  });
}

/** Pure helper (tested): the list with one item's availability changed. */
export function withAvailability(list: MenuItem[] | undefined, id: string, isAvailable: boolean) {
  return list?.map((m) => (m.id === id ? { ...m, isAvailable } : m));
}

/** Optimistic switch: flips at once, rolls back if the server says no. */
export function useToggleAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      adminApi.setMenuItemAvailability(id, isAvailable),
    onMutate: async ({ id, isAvailable }) => {
      await qc.cancelQueries({ queryKey: adminKeys.menuItems() });
      const previous = qc.getQueryData<MenuItem[]>(adminKeys.menuItems());
      qc.setQueryData<MenuItem[]>(adminKeys.menuItems(), (list) =>
        withAvailability(list, id, isAvailable),
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(adminKeys.menuItems(), ctx.previous);
    },
    onSuccess: (item) => {
      qc.setQueryData(adminKeys.menuItem(item.id), item);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: adminKeys.menuItems() }),
  });
}

function useMenuInvalidate() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: adminKeys.menuItems() }),
      qc.invalidateQueries({ queryKey: adminKeys.categories() }),
    ]);
}

export function useSaveMenuItem(id?: string) {
  const qc = useQueryClient();
  const invalidate = useMenuInvalidate();
  return useMutation({
    mutationFn: (body: MenuItemBody) =>
      id ? adminApi.updateMenuItem(id, body) : adminApi.createMenuItem(body),
    onSuccess: (item) => {
      qc.setQueryData(adminKeys.menuItem(item.id), item);
      void invalidate();
    },
  });
}

export function useDeleteMenuItem() {
  const qc = useQueryClient();
  const invalidate = useMenuInvalidate();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteMenuItem(id),
    onSuccess: (_r, id) => {
      qc.setQueryData<MenuItem[]>(adminKeys.menuItems(), (list) => list?.filter((m) => m.id !== id));
      qc.removeQueries({ queryKey: adminKeys.menuItem(id) });
      void invalidate();
    },
  });
}

// ─── Categories ─────────────────────────────────────────────────────────────

export function useCategories() {
  return useQuery({ queryKey: adminKeys.categories(), queryFn: adminApi.listCategories });
}

export function useCategoryMutations() {
  const qc = useQueryClient();
  const invalidate = useMenuInvalidate();
  const refreshRestaurant = () => qc.invalidateQueries({ queryKey: adminKeys.restaurant() });

  const create = useMutation({
    mutationFn: (body: { name: string; sortOrder?: number }) => adminApi.createCategory(body),
    onSuccess: () => {
      void invalidate();
      void refreshRestaurant();
    },
  });
  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => adminApi.updateCategory(id, { name }),
    onSuccess: () => {
      void invalidate();
      void refreshRestaurant();
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminApi.deleteCategory(id),
    onSuccess: () => {
      void invalidate();
      void refreshRestaurant();
    },
  });
  /**
   * Saves a new order: every category whose sortOrder differs from its position gets a PATCH.
   * The list moves at once and rolls back if a request fails.
   */
  const reorder = useMutation({
    mutationFn: async (ordered: AdminCategory[]) => {
      const changed = ordered
        .map((c, index) => ({ c, index }))
        .filter(({ c, index }) => c.sortOrder !== index);
      await Promise.all(
        changed.map(({ c, index }) => adminApi.updateCategory(c.id, { sortOrder: index })),
      );
    },
    onMutate: async (ordered) => {
      await qc.cancelQueries({ queryKey: adminKeys.categories() });
      const previous = qc.getQueryData<AdminCategory[]>(adminKeys.categories());
      qc.setQueryData<AdminCategory[]>(adminKeys.categories(), ordered);
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(adminKeys.categories(), ctx.previous);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.categories() });
      void refreshRestaurant();
    },
  });
  return { create, rename, remove, reorder };
}

/** Pure helper (tested): move one category up (-1) or down (+1). */
export function moveCategory(list: AdminCategory[], index: number, delta: -1 | 1): AdminCategory[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

// ─── Uploads ────────────────────────────────────────────────────────────────

/** Uploads one image and reports progress (0–1). Resolves to the relative URL. */
export function useUploadImage() {
  const [progress, setProgress] = useState(0);
  const mutation = useMutation({
    mutationFn: (file: UploadFile) => {
      setProgress(0);
      return adminApi.uploadImage(file, setProgress);
    },
  });
  return { ...mutation, progress };
}
