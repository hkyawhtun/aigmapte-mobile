/// <reference types="jest" />
import { mockFetch } from '../../../test-utils/mocks';
import { AuthError, authApi } from '../api/auth.api';
import { setAuthToken } from '../../../api/http';
import { env } from '../../../lib/env';

const BASE = env.backendUrl;

const authError = async (p: Promise<unknown>): Promise<AuthError> => {
  try { await p; } catch (e) { if (e instanceof AuthError) return e; throw e; }
  throw new Error('expected AuthError');
};

describe('login (POST admin/login)', () => {
  it('returns the token on success, sends no Authorization header', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1, message: 'Login Successful!', token: 'tok', id: 7 } });
    await expect(authApi.login('a@b.co', 'secret123')).resolves.toEqual({ token: 'tok' });
    expect(calls[0]).toMatchObject({ url: `${BASE}/admin/login`, method: 'POST', body: { email: 'a@b.co', password: 'secret123', user_type: 'mobile' } });
    expect(calls[0]?.headers.Authorization).toBeUndefined();
  });

  it('maps HTTP 401 to invalid_credentials', async () => {
    mockFetch({ status: 401, body: { status: 0, message: 'Invalid credentials. Email or password is incorrect.' } });
    expect((await authError(authApi.login('a@b.co', 'nope'))).code).toBe('invalid_credentials');
  });

  it('maps HTTP 403 to unverified', async () => {
    mockFetch({ status: 403, body: { status: 0, message: 'Account not verified.' } });
    expect((await authError(authApi.login('a@b.co', 'secret123'))).code).toBe('unverified');
  });

  it('rejects a success envelope without a token', async () => {
    mockFetch({ status: 200, body: { status: 1, message: 'Login Successful!' } });
    expect((await authError(authApi.login('a@b.co', 'secret123'))).code).toBe('unknown');
  });

  it('maps offline to network', async () => {
    mockFetch('offline');
    expect((await authError(authApi.login('a@b.co', 'secret123'))).code).toBe('network');
  });
});

describe('getUser (GET admin/get-user)', () => {
  it('maps the user DTO to the domain type', async () => {
    setAuthToken('tok');
    mockFetch({ status: 200, body: { status: 1, data: { id: 42, name: 'Aye Chan', email: 'a@b.co', phone: '0912', country: 'Myanmar', password: undefined } } });
    await expect(authApi.getUser()).resolves.toEqual({ id: '42', name: 'Aye Chan', email: 'a@b.co', phone: '0912', country: 'Myanmar' });
    setAuthToken(null);
  });
});

describe('register (GET api/check-user, POST api/register)', () => {
  const input = { name: 'Aye Chan', email: 'new@b.co', phone: '09123456', country: 'Myanmar', password: 'secret123' };

  it('checks for duplicates, then registers with confirm_password', async () => {
    const { calls } = mockFetch(
      { status: 200, body: { status: 1, have_user: 0 } },
      { status: 200, body: { status: 1, message: 'Registeration Successful!', token: 'unscoped', id: 9 } },
    );
    await authApi.register(input);
    expect(calls[0]?.url).toBe(`${BASE}/api/check-user/new%40b.co`);
    expect(calls[1]).toMatchObject({ url: `${BASE}/api/register`, method: 'POST', body: { ...input, confirm_password: 'secret123' } });
  });

  it('stops with email_taken when the account exists', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1, have_user: 1 } });
    expect((await authError(authApi.register(input))).code).toBe('email_taken');
    expect(calls).toHaveLength(1);
  });

  it('passes server field errors through', async () => {
    mockFetch(
      { status: 200, body: { status: 1, have_user: 0 } },
      { status: 200, body: { status: 0, message: 'Validation Failed!', errors: { phone: ['The phone field is required.'] } } },
    );
    const e = await authError(authApi.register(input));
    expect(e.code).toBe('validation');
    expect(e.fieldErrors).toEqual({ phone: ['The phone field is required.'] });
  });
});

describe('email verification (POST api/email-verify, api/resend-verification-code)', () => {
  it('returns the session token for a correct code', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1, token: 'scoped', id: 9 } });
    await expect(authApi.verifyEmail('new@b.co', '123456')).resolves.toEqual({ token: 'scoped' });
    expect(calls[0]?.body).toEqual({ email: 'new@b.co', security_code: '123456' });
  });

  it('maps a wrong code to invalid_code', async () => {
    mockFetch({ status: 200, body: { status: 0, message: 'Email verification failed!' } });
    expect((await authError(authApi.verifyEmail('new@b.co', '000000'))).code).toBe('invalid_code');
  });

  it('resend resolves without exposing the echoed code', async () => {
    mockFetch({ status: 200, body: { status: 1, message: 'sent', code: 654321 } });
    await expect(authApi.resendVerification('new@b.co')).resolves.toBeUndefined();
  });
});

describe('password reset (POST api/reset-password-sent, api/reset-password)', () => {
  it('maps an unknown email to not_registered', async () => {
    mockFetch({ status: 400, body: { status: 0, message: 'Account Not Registered!' } });
    expect((await authError(authApi.requestReset('x@b.co'))).code).toBe('not_registered');
  });

  it('does not mistake a server exception for not_registered', async () => {
    mockFetch({ status: 400, body: { status: 0, message: 'Exception Error!', developer_message: 'mail down' } });
    expect((await authError(authApi.requestReset('x@b.co'))).code).toBe('unknown');
  });

  it('sends the backend field names for the reset', async () => {
    const { calls } = mockFetch({ status: 200, body: { status: 1, message: 'Reset Password Successful!', token: 't', id: 1 } });
    await authApi.resetPassword('a@b.co', '112233', 'newpass99');
    expect(calls[0]).toMatchObject({
      url: `${BASE}/api/reset-password`,
      body: { email: 'a@b.co', password: 'newpass99', confirmPassword: 'newpass99', security_code: '112233' },
    });
  });

  it('maps a wrong reset code to invalid_code', async () => {
    mockFetch({ status: 200, body: { status: 0, message: 'Reset Password Failed!' } });
    expect((await authError(authApi.resetPassword('a@b.co', '000000', 'newpass99'))).code).toBe('invalid_code');
  });
});
