import { Platform } from 'react-native';
import { adminApi } from '../admin';
import { api } from '../client';

const file = { uri: 'blob:http://localhost/1', name: 'dish.png', type: 'image/png' };

describe('adminApi.uploadImage', () => {
  const os = Platform.OS;
  const append = jest.fn();
  const realFormData = globalThis.FormData;
  const realFetch = globalThis.fetch;

  beforeEach(() => {
    append.mockClear();
    globalThis.FormData = jest.fn(() => ({ append })) as unknown as typeof FormData;
    jest.spyOn(api, 'post').mockResolvedValue({ data: { url: '/uploads/1.png' } } as never);
  });
  afterEach(() => {
    Platform.OS = os;
    globalThis.FormData = realFormData;
    globalThis.fetch = realFetch;
    jest.restoreAllMocks();
  });

  it('sends the file bytes on web', async () => {
    const blob = { size: 4 };
    Platform.OS = 'web';
    globalThis.fetch = jest.fn().mockResolvedValue({ blob: async () => blob });
    await expect(adminApi.uploadImage(file)).resolves.toEqual({ url: '/uploads/1.png' });
    expect(append).toHaveBeenCalledWith('image', blob, 'dish.png');
  });

  it('sends the native file descriptor on phones', async () => {
    Platform.OS = 'android';
    await adminApi.uploadImage(file);
    expect(append).toHaveBeenCalledWith('image', file);
  });
});
