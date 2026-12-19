/// <reference types="jest" />
import { mockFetch } from '../../test-utils/mocks';
import { ApiError, request, setAuthToken, setUnauthorizedHandler } from '../http';
import { env } from '../../lib/env';

const caught = async (p: Promise<unknown>): Promise<ApiError> => {
  try { await p; } catch (e) { if (e instanceof ApiError) return e; throw e; }
  throw new Error('expected ApiError');
};

afterEach(() => { setAuthToken(null); setUnauthorizedHandler(null); jest.useRealTimers(); });

describe('test isolation', () => {
  it('points tests at a non-routable host, never the production default', () => {
    expect(env.backendUrl).toBe('https://api.test.invalid');
  });
});

describe('request — error normalisation', () => {
  it('turns HTTP 200 { status: 0 } into an api error with the server message', async () => {
    mockFetch({ status: 200, body: { status: 0, message: 'OTP Failed!' } });
    const e = await caught(request('api/otp-confirm', { method: 'POST', body: {} }));
    expect(e.kind).toBe('api');
    expect(e.message).toBe('OTP Failed!');
  });

  it('turns HTTP 200 validation envelopes into field errors', async () => {
    mockFetch({ status: 200, body: { status: 0, message: 'Validation Failed!', errors: { email: ['The email field is required.'] } } });
    const e = await caught(request('api/register', { method: 'POST', body: {} }));
    expect(e.kind).toBe('validation');
    expect(e.message).toBe('The email field is required.');
    expect(e.fieldErrors).toEqual({ email: ['The email field is required.'] });
  });

  it('handles Laravel 422 validation responses', async () => {
    mockFetch({ status: 422, body: { status: 0, message: 'Validation Failed!', errors: { password: ['Too short.'] } } });
    const e = await caught(request('api/reset-password', { method: 'POST', body: {} }));
    expect(e.kind).toBe('validation');
    expect(e.httpStatus).toBe(422);
  });

  it('never surfaces developer_message and hides catch-all messages', async () => {
    mockFetch({ status: 400, body: { status: 0, message: 'Exception Error!', developer_message: 'SQLSTATE[23000] users.email' } });
    const e = await caught(request('api/register', { method: 'POST', body: {} }));
    expect(e.kind).toBe('http');
    expect(e.message).not.toMatch(/SQLSTATE|Exception/);
  });

  it('reports offline as a network error', async () => {
    mockFetch('offline');
    expect((await caught(request('api/country'))).kind).toBe('network');
  });

  it('reports a timeout after 15 s', async () => {
    jest.useFakeTimers();
    globalThis.fetch = jest.fn((_url: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    })) as typeof fetch;
    const p = caught(request('api/country'));
    jest.advanceTimersByTime(15000);
    expect((await p).kind).toBe('timeout');
  });

  it('maps 429 to a throttled error', async () => {
    mockFetch({ status: 429, body: { message: 'Too Many Attempts.' } });
    expect((await caught(request('admin/login', { method: 'POST', body: {} }))).kind).toBe('throttled');
  });
});

describe('request — authentication', () => {
  it('attaches the Bearer token only when auth is requested', async () => {
    setAuthToken('tok-123');
    const { calls } = mockFetch({ status: 200, body: { status: 1 } }, { status: 200, body: { status: 1 } });
    await request('admin/get-user', { auth: true });
    await request('api/country');
    expect(calls[0]?.headers.Authorization).toBe('Bearer tok-123');
    expect(calls[1]?.headers.Authorization).toBeUndefined();
  });

  it('expires the session on a 401 from an authenticated request', async () => {
    const expire = jest.fn();
    setUnauthorizedHandler(expire);
    setAuthToken('revoked');
    mockFetch({ status: 401, body: { message: 'Unauthenticated.' } });
    const e = await caught(request('admin/get-user', { auth: true }));
    expect(e.kind).toBe('unauthorized');
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it('does not expire the session on a 401 from login (wrong password)', async () => {
    const expire = jest.fn();
    setUnauthorizedHandler(expire);
    mockFetch({ status: 401, body: { status: 0, message: 'Invalid credentials. Email or password is incorrect.' } });
    const e = await caught(request('admin/login', { method: 'POST', body: {} }));
    expect(e.kind).toBe('unauthorized');
    expect(expire).not.toHaveBeenCalled();
  });

  it('fails fast without a request when auth is needed but there is no token', async () => {
    const { calls } = mockFetch();
    expect((await caught(request('admin/get-user', { auth: true }))).kind).toBe('unauthorized');
    expect(calls).toHaveLength(0);
  });
});
