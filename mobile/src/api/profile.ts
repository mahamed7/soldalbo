// Customer profile and saved addresses (API_DOCUMENTATION §4). Owner: Subagent 1 (customer-screens).
// Shapes match server/src/controllers/profile.controller.js and validators/profile.schemas.js.
import type { Address, User } from '../types/api';
import { api } from './client';

/** Server rule (profile.service MAX_ADDRESSES). */
export const MAX_ADDRESSES = 10;

export interface UpdateProfileBody {
  name?: string;
  /** Normalized "+252…" number. */
  phone?: string;
  /** '' or null removes the email. */
  email?: string | null;
}

export interface AddressInput {
  label: string;
  city?: string;
  district: string;
  /** '' or null clears it on update. */
  street?: string | null;
  landmark: string;
  notes?: string | null;
  isDefault?: boolean;
}

export const profileApi = {
  update: (body: UpdateProfileBody) => api.patch<{ user: User }>('/me', body).then((r) => r.data.user),

  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    // New tokens for this device; the server signs out every other device.
    api.patch<{ accessToken: string; refreshToken: string }>('/me/password', body).then((r) => r.data),

  addresses: () => api.get<Address[]>('/me/addresses').then((r) => r.data),

  createAddress: (body: AddressInput) =>
    api.post<Address>('/me/addresses', body).then((r) => r.data),

  updateAddress: (id: string, body: Partial<AddressInput>) =>
    api.patch<Address>(`/me/addresses/${id}`, body).then((r) => r.data),

  deleteAddress: (id: string) => api.delete<object>(`/me/addresses/${id}`).then(() => undefined),
};
