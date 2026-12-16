import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorDetail, ApiFailure, ApiMeta, ApiSuccess } from '../types/api';
import { apiConfig } from '../config/api';
import { tokenStore } from './tokenStore';

export const API_ORIGIN = apiConfig.origin;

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

/** null = the server ended this session. Throws when the server could not answer. */
async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return null;
  try {
    const res = await axios.post<ApiSuccess<{ accessToken: string; refreshToken: string }>>(
      `${API_ORIGIN}/api/v1/auth/refresh`,
      { refreshToken },
      { timeout: 15_000 },
    );
    // Logged out (or in as someone else) while this was running: do not bring the old session back.
    if (tokenStore.getRefresh() !== refreshToken) return null;
    await tokenStore.set(res.data.data);
    return res.data.data.accessToken;
  } catch (err) {
    const failure = err as AxiosError<ApiFailure>;
    if (failure.response?.status === 401) return null;
    // No connection, a busy server or a server error says nothing about the session: keep it.
    throw toAppError(failure);
  }
}

http.interceptors.response.use(undefined, async (error: AxiosError<ApiFailure>) => {
  const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  const code = error.response?.data?.error?.code;

  const sentToken = original?.headers?.Authorization;

  if (error.response?.status === 401 && code === 'TOKEN_EXPIRED' && original && !original._retried) {
    original._retried = true;
    const current = tokenStore.getAccess();
    // Another request may already have renewed the session while this one was on its way.
    const token =
      current && sentToken !== `Bearer ${current}`
        ? current
        : await (refreshing = refreshing ?? refreshAccessToken().finally(() => (refreshing = null)));
    if (token) {
      original.headers.Authorization = `Bearer ${token}`;
      // Renewing replaced the refresh token, so logout must end the new one.
      if (original.url === '/auth/logout') original.data = { refreshToken: tokenStore.getRefresh() };
      return http(original);
    }
    if (tokenStore.getAccess() === current) {
      await tokenStore.clear();
      onSessionExpired();
    }
  } else if (
    // The account was disabled or the token is no longer accepted. A wrong password on the login
    // screens is also a 401, but carries INVALID_CREDENTIALS.
    error.response?.status === 401 &&
    code === 'UNAUTHENTICATED' &&
    sentToken &&
    sentToken === `Bearer ${tokenStore.getAccess()}`
  ) {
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
