import { resolveApiConfig } from '../api';

const dev = { isDev: true, platform: 'android' };
const prod = { isDev: false, platform: 'android' };

describe('resolveApiConfig', () => {
  it('uses the configured address without a trailing path', () => {
    expect(resolveApiConfig({ ...prod, envUrl: ' https://api.example.com/api/v1/ ' }).origin).toBe('https://api.example.com');
    expect(resolveApiConfig({ ...dev, envUrl: 'http://192.168.1.20:4000/' }).origin).toBe('http://192.168.1.20:4000');
  });

  it('finds the development computer from the Expo host', () => {
    expect(resolveApiConfig({ ...dev, expoHost: '192.168.1.20:8081' }).origin).toBe('http://192.168.1.20:4000');
  });

  it('maps localhost to the computer inside the Android emulator only', () => {
    expect(resolveApiConfig({ ...dev, expoHost: 'localhost:8081' }).origin).toBe('http://10.0.2.2:4000');
    expect(resolveApiConfig({ ...dev, platform: 'web', expoHost: 'localhost:8081' }).origin).toBe('http://localhost:4000');
  });

  it.each([undefined, '', 'http://localhost:4000', 'https://127.0.0.1', 'http://api.example.com', 'api.example.com'])(
    'refuses %p in a release build',
    (envUrl) => {
      const config = resolveApiConfig({ ...prod, envUrl, expoHost: '192.168.1.20:8081' });
      expect(config.origin).toBe('');
      expect(config.error).toBeTruthy();
    },
  );
});
