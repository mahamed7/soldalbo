// Restaurant settings (API_DOCUMENTATION §6.6). Every save returns the whole Restaurant, which
// replaces the cached copy.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminApi,
  type FulfillmentBody,
  type PaymentMethodsBody,
  type RestaurantProfileBody,
} from '../../api/admin';
import type { Restaurant } from '../../types/api';
import { useAuth } from '../useAuth';
import { adminKeys } from './keys';

export function useRestaurantSettings() {
  return useQuery({ queryKey: adminKeys.restaurant(), queryFn: adminApi.getRestaurant });
}

function useOnSaved() {
  const qc = useQueryClient();
  const { updateRestaurant } = useAuth();
  return (restaurant: Restaurant) => {
    qc.setQueryData(adminKeys.restaurant(), restaurant);
    void qc.invalidateQueries({ queryKey: adminKeys.profile() });
    // Keep the header/role context in sync from the server's saved restaurant response.
    updateRestaurant(restaurant);
  };
}

/** Open/closed switch. Optimistic, rolls back on error. */
export function useSetAcceptingOrders() {
  const qc = useQueryClient();
  const onSaved = useOnSaved();
  return useMutation({
    mutationFn: (value: boolean) => adminApi.setAcceptingOrders(value),
    onMutate: async (value) => {
      await qc.cancelQueries({ queryKey: adminKeys.restaurant() });
      const previous = qc.getQueryData<Restaurant>(adminKeys.restaurant());
      if (previous) qc.setQueryData(adminKeys.restaurant(), { ...previous, isAcceptingOrders: value });
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(adminKeys.restaurant(), ctx.previous);
    },
    onSuccess: onSaved,
  });
}

export function useUpdateRestaurant() {
  const onSaved = useOnSaved();
  return useMutation({
    mutationFn: (body: RestaurantProfileBody) => adminApi.updateRestaurant(body),
    onSuccess: onSaved,
  });
}

export function useUpdateFulfillment() {
  const onSaved = useOnSaved();
  return useMutation({
    mutationFn: (body: FulfillmentBody) => adminApi.updateFulfillment(body),
    onSuccess: onSaved,
  });
}

export function useUpdatePaymentMethods() {
  const onSaved = useOnSaved();
  return useMutation({
    mutationFn: (body: PaymentMethodsBody) => adminApi.updatePaymentMethods(body),
    onSuccess: onSaved,
  });
}
