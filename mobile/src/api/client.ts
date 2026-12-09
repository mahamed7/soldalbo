import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorDetail, ApiFailure, ApiMeta, ApiSuccess } from '../types/api';
import { tokenStore } from './tokenStore';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';
export const API_ORIGIN = API_URL.replace(/\/$/, '');

/** Image URLs from the API are relative (/uploads/abc.webp); make them absolute. */
export const assetUrl = (path?: string) =>
  !path ? undefined : /^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`;

/** Thrown for every failed request. Screens show `message`; forms map `details` to fields. */
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = 'AppError';
  }
}

const http = axios.create({
  baseURL: `${API_ORIGIN}/api/v1`,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Called when the session cannot be refreshed; AuthContext routes to Welcome.
let onSessionExpired: () => void = () => {};
export const setSessionExpiredHandler = (fn: () => void) => {
  onSessionExpired = fn;
};

// One refresh at a time; requests that fail meanwhile wait for it.
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return null;
  try {
    const res = await axios.post<ApiSuccess<{ accessToken: string; refreshToken: string }>>(
      `${API_ORIGIN}/api/v1/auth/refresh`,
      { refreshToken },
      { timeout: 15_000 },
    );
    await tokenStore.set(res.data.data);
    return res.data.data.accessToken;
  } catch {
    return null;
  }
}

http.interceptors.response.use(undefined, async (error: AxiosError<ApiFailure>) => {
  const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  const code = error.response?.data?.error?.code;

  if (error.response?.status === 401 && code === 'TOKEN_EXPIRED' && original && !original._retried) {
    original._retried = true;
    refreshing = refreshing ?? refreshAccessToken().finally(() => (refreshing = null));
    const token = await refreshing;
    if (token) {
      original.headers.Authorization = `Bearer ${token}`;
      return http(original);
    }
    await tokenStore.clear();
    onSessionExpired();
  }
  throw toAppError(error);
});

function toAppError(error: AxiosError<ApiFailure>): AppError {
  const body = error.response?.data;
  if (body && body.success === false && body.error) {
    return new AppError(error.response!.status, body.error.code, body.error.message, body.error.details);
  }
  if (error.code === 'ECONNABORTED') {
    return new AppError(0, 'TIMEOUT', 'The server took too long to answer. Please try again.');
  }
  if (!error.response) {
    return new AppError(0, 'NETWORK_ERROR', 'No connection. Check your internet and try again.');
  }
  return new AppError(error.response.status, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
}

/** Unwraps the { success, data, meta } envelope. */
async function request<T>(config: AxiosRequestConfig): Promise<{ data: T; meta?: ApiMeta }> {
  const res = await http.request<ApiSuccess<T>>(config);
  return { data: res.data.data, meta: res.data.meta };
}

export const api = {
  get: <T>(url: string, params?: object) => request<T>({ method: 'GET', url, params }),
  post: <T>(url: string, body?: object, config?: AxiosRequestConfig) =>
    request<T>({ method: 'POST', url, data: body ?? {}, ...config }),
  patch: <T>(url: string, body?: object) => request<T>({ method: 'PATCH', url, data: body ?? {} }),
  delete: <T>(url: string) => request<T>({ method: 'DELETE', url }),
};
