// Admin profile (API_DOCUMENTATION §6.8).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, type AdminProfile } from '../../api/admin';
import { useAuth } from '../useAuth';
import { adminKeys } from './keys';

export function useAdminProfile() {
  return useQuery({ queryKey: adminKeys.profile(), queryFn: adminApi.getProfile });
}

export function useUpdateAdminProfile() {
  const qc = useQueryClient();
  const { refreshMe } = useAuth();
  return useMutation({
    mutationFn: (body: { name?: string; phone?: string; email?: string }) =>
      adminApi.updateProfile(body),
    onSuccess: (user) => {
      qc.setQueryData<AdminProfile>(adminKeys.profile(), (old) => (old ? { ...old, user } : old));
      // The greeting on the dashboard reads the user from AuthContext.
      refreshMe().catch(() => {});
    },
  });
}

export function useChangeAdminPassword() {
  return useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) =>
      adminApi.changePassword(body),
  });
}
