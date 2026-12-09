// Profile and saved-address hooks (API_DOCUMENTATION §4).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { profileApi, type AddressInput, type UpdateProfileBody } from '../../api/profile';
import type { Address } from '../../types/api';
import { useAuth } from '../useAuth';
import { customerKeys } from './keys';

export function useAddresses() {
  return useQuery({
    queryKey: customerKeys.addresses(),
    queryFn: profileApi.addresses,
    staleTime: 30_000,
  });
}

/** After any address change: refetch the list and the user (user.addresses). */
function useAddressesChanged() {
  const queryClient = useQueryClient();
  const { refreshMe } = useAuth();
  return async () => {
    await queryClient.invalidateQueries({ queryKey: customerKeys.addresses() });
    refreshMe().catch(() => {});
  };
}

export function useCreateAddress() {
  const changed = useAddressesChanged();
  return useMutation({
    mutationFn: (body: AddressInput) => profileApi.createAddress(body),
    onSuccess: changed,
  });
}

export function useUpdateAddress() {
  const changed = useAddressesChanged();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<AddressInput> }) =>
      profileApi.updateAddress(id, body),
    onSuccess: changed,
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  const changed = useAddressesChanged();
  return useMutation({
    mutationFn: (id: string) => profileApi.deleteAddress(id),
    // Remove it from the list right away; the refetch fixes the default flag.
    onSuccess: async (_data, id) => {
      queryClient.setQueryData<Address[]>(customerKeys.addresses(), (list) =>
        list?.filter((a) => a.id !== id),
      );
      await changed();
    },
  });
}

/** PATCH /me, then reloads the signed-in user so every screen shows the new details. */
export function useUpdateProfile() {
  const { refreshMe } = useAuth();
  return useMutation({
    mutationFn: (body: UpdateProfileBody) => profileApi.update(body),
    onSuccess: async () => {
      await refreshMe().catch(() => {});
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) =>
      profileApi.changePassword(body),
  });
}
