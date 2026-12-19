/// <reference types="jest" />
import { mockFetch, secureStore } from '../../../test-utils/mocks';
import { request, setAuthToken } from '../../../api/http';
import { endSession, restoreSession, startSession } from '../session';
import { env } from '../../../lib/env';

const KEY = 'aigma.accessToken';
const USER = { id: 5, name: 'Aye Chan', email: 'a@b.co' };
const ok = (body: Record<string, unknown> = {}) => ({ status: 200, body: { status: 1, ...body } });

beforeEach(() => { secureStore.clear(); setAuthToken(null); });

describe('restoreSession (app launch)', () => {
  it('is signed out with no stored token and makes no request', async () => {
    const { calls } = mockFetch();
    await expect(restoreSession()).resolves.toEqual({ status: 'signedOut' });
    expect(calls).toHaveLength(0);
  });

  it('validates a stored token with get-user and restores the user', async () => {
    secureStore.set(KEY, 'stored');
    const { calls } = mockFetch(ok({ data: USER }));
    await expect(restoreSession()).resolves.toEqual({ status: 'signedIn', user: { id: '5', name: 'Aye Chan', email: 'a@b.co' } });
    expect(calls[0]?.headers.Authorization).toBe('Bearer stored');
  });

  it('clears an expired/revoked token (401)', async () => {
    secureStore.set(KEY, 'revoked');
    mockFetch({ status: 401, body: { message: 'Unauthenticated.' } });
    await expect(restoreSession()).resolves.toEqual({ status: 'signedOut' });
    expect(secureStore.has(KEY)).toBe(false);
  });

  it('keeps the session when offline (user fetched later)', async () => {
    secureStore.set(KEY, 'stored');
    mockFetch('offline');
    await expect(restoreSession()).resolves.toEqual({ status: 'signedIn', user: null });
    expect(secureStore.get(KEY)).toBe('stored');
  });

  it('keeps the session on a server error (5xx is not proof the token is dead)', async () => {
    secureStore.set(KEY, 'stored');
    mockFetch({ status: 500, body: { message: 'Server Error' } });
    await expect(restoreSession()).resolves.toEqual({ status: 'signedIn', user: null });
    expect(secureStore.get(KEY)).toBe('stored');
  });
});

describe('startSession (after login / email verification)', () => {
  it('persists the token in SecureStore when "remember me" is on', async () => {
    mockFetch(ok({ data: USER }));
    await startSession('fresh', true);
    expect(secureStore.get(KEY)).toBe('fresh');
  });

  it('keeps the token in memory only when "remember me" is off', async () => {
    secureStore.set(KEY, 'old');
    const { calls } = mockFetch(ok({ data: USER }), ok());
    await startSession('fresh', false);
    expect(secureStore.has(KEY)).toBe(false);
    await request('admin/get-user', { auth: true });
    expect(calls[1]?.headers.Authorization).toBe('Bearer fresh');
  });

  it('does not keep a token that fails validation', async () => {
    mockFetch('offline');
    await expect(startSession('fresh', true)).rejects.toMatchObject({ code: 'network' });
    expect(secureStore.has(KEY)).toBe(false);
    await expect(request('admin/get-user', { auth: true })).rejects.toMatchObject({ kind: 'unauthorized' });
  });
});

describe('endSession (logout)', () => {
  it('revokes the token on the server, then clears it locally', async () => {
    secureStore.set(KEY, 'live');
    setAuthToken('live');
    const { calls } = mockFetch(ok({ message: 'Logout Successful!' }));
    await endSession();
    expect(calls[0]).toMatchObject({ url: `${env.backendUrl}/admin/logout`, method: 'POST' });
    expect(calls[0]?.headers.Authorization).toBe('Bearer live');
    expect(secureStore.has(KEY)).toBe(false);
  });

  it('still signs out locally when offline', async () => {
    secureStore.set(KEY, 'live');
    setAuthToken('live');
    mockFetch('offline');
    await endSession();
    expect(secureStore.has(KEY)).toBe(false);
  });
});

describe('logging hygiene', () => {
  it('never writes to the console during a full sign-in → sign-out cycle', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map(m => jest.spyOn(console, m).mockImplementation(() => {}));
    mockFetch(ok({ data: USER }), { status: 401, body: {} }, ok());
    await startSession('tok-secret', true);
    await request('admin/get-user', { auth: true }).catch(() => {});
    setAuthToken('tok-secret');
    await endSession();
    for (const spy of spies) { expect(spy).not.toHaveBeenCalled(); spy.mockRestore(); }
  });
});
