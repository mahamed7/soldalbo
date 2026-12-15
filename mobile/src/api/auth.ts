import type { AuthResult, RestaurantSummary, User } from '../types/api';
import { api } from './client';

export type PasswordResetDeliveryMode = 'sent' | 'development-log' | 'test' | 'unavailable';

export const authApi = {
  register: (body: { name: string; phone: string; email?: string; password: string }) =>
    api.post<AuthResult>('/auth/register', body).then((r) => r.data),

  login: (body: { identifier: string; password: string }) =>
    api.post<AuthResult>('/auth/login', body).then((r) => r.data),

  adminLogin: (body: { identifier: string; password: string }) =>
    api.post<AuthResult>('/auth/admin/login', body).then((r) => r.data),

  logout: (refreshToken: string) => api.post<object>('/auth/logout', { refreshToken }),

  me: () =>
    api.get<{ user: User; restaurant?: RestaurantSummary }>('/auth/me').then((r) => r.data),

  forgotPassword: (identifier: string) =>
    api.post<{ deliveryMode: PasswordResetDeliveryMode }>('/auth/forgot-password', { identifier }).then((r) => r.data),

  resetPassword: (body: { identifier: string; code: string; newPassword: string }) =>
    api.post<object>('/auth/reset-password', body),
};
