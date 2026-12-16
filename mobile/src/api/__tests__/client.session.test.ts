import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { api, setSessionExpiredHandler } from '../client';
import { tokenStore as store } from '../tokenStore';

jest.mock('../../config/api', () => {
  // Runs while the client is being imported, before it creates its axios instance.
  jest.requireActual('axios').defaults.adapter = (config: InternalAxiosRequestConfig) => mockServer(config);
  return { apiConfig: { origin: 'https://api.test' } };
});
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

type Reply = { status: number; body: unknown } | 'drop';
type Route = (auth?: string, body?: { refreshToken?: string }) => Reply;
let mockRoutes: Record<string, Route>;

// Plays the server below axios, so the interceptors run exactly as they do in the app.
const mockServer: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  const path = `${config.baseURL ?? ''}${config.url}`.replace('https://api.test/api/v1', '');
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
  const reply = mockRoutes[path](config.headers.Authorization as string | undefined, body);
  if (reply === 'drop') throw new AxiosError('Network Error', 'ERR_NETWORK', config);
  const response = { status: reply.status, data: reply.body, statusText: '', headers: {}, config };
  if (reply.status >= 400) throw new AxiosError('failed', undefined, config, undefined, response);
  return response;
};

const fail = (status: number, code: string): Reply => ({
  status,
  body: { success: false, error: { code, message: code } },
});
const ok = (data: unknown): Reply => ({ status: 200, body: { success: true, data } });
const meFor = (valid: string) => (auth?: string) =>
  auth === `Bearer ${valid}` ? ok({ id: 1 }) : fail(401, 'TOKEN_EXPIRED');

const expired = jest.fn();
const call = () => api.get<{ id: number }>('/me');


beforeAll(() => {
  setSessionExpiredHandler(expired);
});
beforeEach(async () => {
  expired.mockClear();
  await store.set({ accessToken: 'old', refreshToken: 'r1' });
});

describe('session renewal', () => {
  it('renews once for several requests and repeats them', async () => {
    const refresh = jest.fn(() => ok({ accessToken: 'new', refreshToken: 'r2' }));
    mockRoutes = { '/me': meFor('new'), '/auth/refresh': refresh };
    const results = await Promise.all([call(), call(), call()]);
    expect(results.map((r) => r.data)).toEqual([{ id: 1 }, { id: 1 }, { id: 1 }]);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(store.getRefresh()).toBe('r2');
  });

  it.each<[string, Reply, string]>([
    ['the connection drops', 'drop', 'NETWORK_ERROR'],
    ['the server has an error', fail(500, 'INTERNAL_ERROR'), 'INTERNAL_ERROR'],
    ['the server is busy', fail(429, 'RATE_LIMITED'), 'RATE_LIMITED'],
  ])('keeps the session when %s', async (_name, reply, code) => {
    mockRoutes = { '/me': meFor('new'), '/auth/refresh': () => reply };
    await expect(call()).rejects.toMatchObject({ code });
    expect(store.getRefresh()).toBe('r1');
    expect(expired).not.toHaveBeenCalled();
  });

  it('signs out when the server refuses the session', async () => {
    mockRoutes = { '/me': meFor('new'), '/auth/refresh': () => fail(401, 'UNAUTHENTICATED') };
    await expect(call()).rejects.toMatchObject({ status: 401 });
    expect(store.getRefresh()).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('signs out when the account is disabled', async () => {
    mockRoutes = { '/me': () => fail(401, 'UNAUTHENTICATED') };
    await expect(call()).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('does not bring a session back after logout', async () => {
    mockRoutes = {
      '/me': meFor('new'),
      '/auth/refresh': () => {
        void store.clear();
        return ok({ accessToken: 'new', refreshToken: 'r2' });
      },
    };
    await expect(call()).rejects.toMatchObject({ status: 401 });
    expect(store.getRefresh()).toBeNull();
    expect(store.getAccess()).toBeNull();
  });

  it('logs out of the renewed session when the access token had expired', async () => {
    const ended: (string | undefined)[] = [];
    mockRoutes = {
      '/auth/refresh': () => ok({ accessToken: 'new', refreshToken: 'r2' }),
      '/auth/logout': (auth, body) => {
        if (auth !== 'Bearer new') return fail(401, 'TOKEN_EXPIRED');
        ended.push(body?.refreshToken);
        return ok({});
      },
    };
    await api.post('/auth/logout', { refreshToken: 'r1' });
    expect(ended).toEqual(['r2']);
  });
});
