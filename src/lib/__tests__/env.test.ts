/// <reference types="jest" />
import { resolveEnv, type EnvVars } from '../env';

const PROD_API = 'https://ptebackend.aigmapte.com';
const PROD_STT = 'https://vosk-st.aigmapte.com';
const safe = { apiUrl: 'https://api.test.invalid', sttUrl: 'https://stt.test.invalid' };
const DEV = true;
const RELEASE = false;

/** env.ts reads process.env at import, so each case loads a fresh copy. */
function loadEnv(vars: Record<string, string | undefined>): () => unknown {
  return () => {
    const saved = { ...process.env };
    Object.assign(process.env, vars);
    for (const [k, v] of Object.entries(vars)) if (v === undefined) delete process.env[k];
    try {
      let mod: unknown;
      jest.isolateModules(() => { mod = require('../env'); });
      return mod;
    } finally {
      process.env = saved;
    }
  };
}

describe('environment isolation', () => {
  it.each(['development', 'preview', undefined])('has no default servers in %s', appEnv => {
    for (const dev of [DEV, RELEASE]) {
      expect(() => resolveEnv({ appEnv, apiUrl: undefined, sttUrl: safe.sttUrl }, dev)).toThrow('EXPO_PUBLIC_API_URL is not set');
      expect(() => resolveEnv({ appEnv, apiUrl: safe.apiUrl, sttUrl: '  ' }, dev)).toThrow('EXPO_PUBLIC_STT_URL is not set');
    }
  });

  it.each([
    PROD_API, `${PROD_API}/`, 'http://PTEBackend.AigmaPTE.com', `${PROD_API}:443/api`, `${PROD_API}.`,
    'https://user@ptebackend.aigmapte.com', PROD_STT,
  ])('refuses the production address %s outside a production release', address => {
    for (const vars of [{ appEnv: 'development', ...safe, apiUrl: address }, { appEnv: 'development', ...safe, sttUrl: address }]) {
      expect(() => resolveEnv(vars, DEV)).toThrow('points at the production server');
    }
  });

  it('refuses production in a preview build, and in a dev build even when marked production', () => {
    const production: EnvVars = { appEnv: 'preview', apiUrl: PROD_API, sttUrl: safe.sttUrl };
    expect(() => resolveEnv(production, RELEASE)).toThrow('points at the production server');
    expect(() => resolveEnv({ ...production, appEnv: 'production' }, DEV)).toThrow('points at the production server');
    expect(() => resolveEnv({ appEnv: 'production', apiUrl: undefined, sttUrl: undefined }, DEV)).toThrow('is not set');
  });

  it('refuses the unfilled eas.json placeholder', () => {
    expect(() => resolveEnv({ appEnv: 'preview', ...safe, apiUrl: 'https://REPLACE-WITH-STAGING-HOST' }, RELEASE)).toThrow('placeholder');
  });

  it('allows local http servers in development only', () => {
    const local = { appEnv: 'development', apiUrl: 'http://127.0.0.1:8000/', sttUrl: 'http://192.168.1.20:5000' };
    expect(resolveEnv(local, DEV)).toEqual({ appEnv: 'development', backendUrl: 'http://127.0.0.1:8000', sttUrl: 'http://192.168.1.20:5000' });
    expect(() => resolveEnv(local, RELEASE)).toThrow('https://');
  });

  it('allows a preview build against staging', () => {
    expect(resolveEnv({ appEnv: 'preview', ...safe }, RELEASE)).toMatchObject({ backendUrl: safe.apiUrl, sttUrl: safe.sttUrl });
  });

  it('keeps the production servers for a production release build', () => {
    expect(resolveEnv({ appEnv: 'production', apiUrl: undefined, sttUrl: undefined }, RELEASE))
      .toEqual({ appEnv: 'production', backendUrl: PROD_API, sttUrl: PROD_STT });
  });

  it('rejects a misspelt environment name', () => {
    expect(() => resolveEnv({ appEnv: 'prod', ...safe }, RELEASE)).toThrow('EXPO_PUBLIC_APP_ENV');
  });

  it('applies the guard when the app imports the module', () => {
    expect(loadEnv({ EXPO_PUBLIC_API_URL: undefined })).toThrow('EXPO_PUBLIC_API_URL is not set');
    expect(loadEnv({ EXPO_PUBLIC_STT_URL: PROD_STT })).toThrow('points at the production server');
    expect(loadEnv({})).not.toThrow(); // the safe values from test-utils/setup.ts
  });
});

describe('test network isolation', () => {
  it('fails any request a test did not mock', async () => {
    await expect(fetch('https://api.test.invalid/x')).rejects.toThrow('Unmocked network request');
    expect(() => new XMLHttpRequest().open('POST', 'https://stt.test.invalid/transcribe')).toThrow('Unmocked network request');
    expect(() => new WebSocket('wss://api.test.invalid')).toThrow('Unmocked network request');
  });
});
