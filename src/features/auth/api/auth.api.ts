/**
 * AIGMA authentication endpoints — verified against aigma-backend `sta_dev` (Laravel 13, Passport 13).
 *
 *   login              POST admin/login                 users table, guard `auth:api`; 401 bad creds, 403 unverified
 *   getUser            GET  admin/get-user              auth:api
 *   logout             POST admin/logout                auth:api — revokes the current token
 *   register           POST api/register                creates an unverified user and emails a 6-digit code
 *   emailTaken         GET  api/check-user/{email}      `{ have_user: 0 | 1 }` (register does not check duplicates)
 *   verifyEmail        POST api/email-verify            { email, security_code } → activates account, returns token
 *   resendVerification POST api/resend-verification-code
 *   requestReset       POST api/reset-password-sent     emails a 6-digit code
 *   resetPassword      POST api/reset-password          { email, password, confirmPassword, security_code }
 *   countries          GET  api/country
 *
 * Not used, with reasons:
 *   api/login          broken on sta_dev (reads an undefined `$user`; issues a `customers` token)
 *   api/get-user, api/logout  require `auth:customer-api` + `customer` scope — tokens from admin/login don't qualify
 *   api/sms-verify, api/otp-confirm, api/reset-sms-verify, api/reset-otp-confirm
 *                      check the legacy `customers` table and are not required by register/reset-password.
 *                      (Despite the names, all of these send email, not SMS.)
 *
 * Tokens are Passport personal access tokens (Bearer). There is no refresh endpoint.
 */
import { ApiError, request, getData } from '../../../api/http';
import { each, num, optStr, record, str } from '../../../api/guards';

export type User = { id: string; name: string; email: string; phone?: string; country?: string };
export type CodePurpose = 'register' | 'reset';
export type SocialProvider = 'google' | 'facebook' | 'apple';
export type Country = { id: number; name: string };
export type RegisterInput = { name: string; email: string; phone: string; country: string; password: string };

export type AuthErrorCode =
  | 'invalid_credentials' | 'unverified' | 'email_taken' | 'not_registered' | 'invalid_code'
  | 'validation' | 'network' | 'session_expired' | 'throttled' | 'unknown';

export class AuthError extends Error {
  constructor(public code: AuthErrorCode, message: string, public fieldErrors?: Record<string, string[]>) { super(message); }
}

/** Converts transport errors into domain errors. `overrides` maps an ApiError kind to a specific code/message. */
function toAuthError(e: unknown, overrides: Partial<Record<ApiError['kind'], [AuthErrorCode, string?]>> = {}): AuthError {
  if (e instanceof AuthError) return e;
  if (!(e instanceof ApiError)) return new AuthError('unknown', 'Something went wrong. Please try again.');
  const o = overrides[e.kind];
  if (o) return new AuthError(o[0], o[1] ?? e.message, e.fieldErrors);
  switch (e.kind) {
    case 'network': case 'timeout': return new AuthError('network', e.message);
    case 'unauthorized': return new AuthError('session_expired', e.message);
    case 'validation': return new AuthError('validation', e.message, e.fieldErrors);
    case 'throttled': return new AuthError('throttled', e.message);
    default: return new AuthError('unknown', e.message);
  }
}

const tokenOf = (body: Record<string, unknown>): string => {
  try { return str(body.token); } catch { throw new AuthError('unknown', 'Unexpected response from the server.'); }
};

export function toUser(raw: unknown): User {
  const r = record(raw);
  return { id: String(num(r.id)), name: str(r.name), email: str(r.email), phone: optStr(r.phone), country: optStr(r.country) };
}

const post = (path: string, body?: Record<string, unknown>, auth = false) => request(path, { method: 'POST', body, auth });

export const authApi = {
  async login(email: string, password: string): Promise<{ token: string }> {
    try {
      // `user_type` is read by the backend for visitor statistics (desktop vs mobile).
      return { token: tokenOf(await post('admin/login', { email, password, user_type: 'mobile' })) };
    } catch (e) {
      throw toAuthError(e, {
        unauthorized: ['invalid_credentials', 'Incorrect email or password. Please try again.'],
        forbidden: ['unverified', 'Please verify your email to finish setting up your account.'],
      });
    }
  },

  async getUser(): Promise<User> {
    try {
      const body = await request('admin/get-user', { auth: true });
      try { return toUser(body.data); } catch { throw new AuthError('unknown', 'Unexpected response from the server.'); }
    } catch (e) {
      throw toAuthError(e);
    }
  },

  async logout(): Promise<void> {
    await post('admin/logout', undefined, true);
  },

  async emailTaken(email: string): Promise<boolean> {
    const body = await request(`api/check-user/${encodeURIComponent(email)}`);
    return num(body.have_user) === 1;
  },

  async register(input: RegisterInput): Promise<void> {
    try {
      if (await authApi.emailTaken(input.email)) {
        throw new AuthError('email_taken', 'An account with this email already exists. Try signing in instead.');
      }
      // The returned token is unscoped and the account is still unverified, so it is discarded;
      // `verifyEmail` returns the token used for the session.
      await post('api/register', { ...input, confirm_password: input.password });
    } catch (e) {
      throw toAuthError(e);
    }
  },

  async verifyEmail(email: string, code: string): Promise<{ token: string }> {
    try {
      return { token: tokenOf(await post('api/email-verify', { email, security_code: code })) };
    } catch (e) {
      throw toAuthError(e, { api: ['invalid_code', 'That code is incorrect or has expired. Check the latest email we sent.'] });
    }
  },

  /** The backend also echoes the code in this response; it is deliberately ignored. */
  async resendVerification(email: string): Promise<void> {
    try { await post('api/resend-verification-code', { email }); } catch (e) { throw toAuthError(e); }
  },

  async requestReset(email: string): Promise<void> {
    try {
      await post('api/reset-password-sent', { email });
    } catch (e) {
      // Unknown email → HTTP 400 `{ status: 0, message: 'Account Not Registered!' }` (server exceptions are also 400).
      if (e instanceof ApiError && /not registered/i.test(e.message)) {
        throw new AuthError('not_registered', 'We couldn’t find an account with that email.');
      }
      throw toAuthError(e);
    }
  },

  /** `code` is the emailed 6-digit code; the backend validates it here (there is no separate check). */
  async resetPassword(email: string, code: string, password: string): Promise<void> {
    try {
      await post('api/reset-password', { email, password, confirmPassword: password, security_code: code });
    } catch (e) {
      throw toAuthError(e, { api: ['invalid_code', 'That code is incorrect or has expired. Go back and enter the latest code.'] });
    }
  },

  countries: (): Promise<Country[]> =>
    getData('country', d => each(d, v => { const r = record(v); return { id: num(r.id), name: str(r.name) }; })),
};
