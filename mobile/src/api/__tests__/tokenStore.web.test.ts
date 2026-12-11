/// <reference types="jest" />
import * as SecureStore from 'expo-secure-store';
import { createTokenStore } from '../tokenStore';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => 'native-value'),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

describe('tokenStore on web', () => {
  const tokenStore = createTokenStore('web');

  beforeEach(async () => {
    await tokenStore.clear();
    jest.clearAllMocks();
  });

  it('starts signed out without calling native SecureStore', async () => {
    await expect(tokenStore.load()).resolves.toEqual({ accessToken: null, refreshToken: null });
    expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
  });

  it('keeps tokens available in memory for the current browser session only', async () => {
    const tokens = { accessToken: 'access', refreshToken: 'refresh' };
    await tokenStore.set(tokens);

    expect(tokenStore.getAccess()).toBe('access');
    expect(tokenStore.getRefresh()).toBe('refresh');
    await expect(tokenStore.load()).resolves.toEqual(tokens);
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it('clears the in-memory web session without native storage calls', async () => {
    await tokenStore.set({ accessToken: 'access', refreshToken: 'refresh' });
    await tokenStore.clear();

    expect(tokenStore.getAccess()).toBeNull();
    expect(tokenStore.getRefresh()).toBeNull();
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  });

  it('continues to persist tokens in SecureStore on native platforms', async () => {
    const nativeStore = createTokenStore('android');
    await nativeStore.set({ accessToken: 'native-access', refreshToken: 'native-refresh' });

    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(2);
    await nativeStore.clear();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledTimes(2);
  });
});
