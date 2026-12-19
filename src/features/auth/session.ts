import { setAuthToken } from '../../api/http';
import { tokenStorage } from '../../lib/secure-storage';
import { clearResourceCache } from '../../lib/useResource';
import { AuthError, authApi, User } from './api/auth.api';

/**
 * Session lifecycle, kept free of React so it can be unit-tested.
 * The token lives in memory (for requests) and, when "remember me" is on, in SecureStore.
 */
export type RestoreResult =
  | { status: 'signedOut' }
  /** `user` is null when the token exists but could not be checked (offline / server error); validated on next request. */
  | { status: 'signedIn'; user: User | null };

export async function restoreSession(): Promise<RestoreResult> {
  let token: string | null = null;
  try { token = await tokenStorage.get(); } catch { /* unreadable keystore → treat as signed out */ }
  if (!token) return { status: 'signedOut' };
  setAuthToken(token);
  try {
    return { status: 'signedIn', user: await authApi.getUser() };
  } catch (e) {
    // Only a 401 proves the token is dead. Offline or a server outage must not sign the student out.
    if (e instanceof AuthError && e.code === 'session_expired') {
      await clearSession();
      return { status: 'signedOut' };
    }
    return { status: 'signedIn', user: null };
  }
}

/** Validates a freshly issued token with `get-user`, then persists it if `remember` is set. */
export async function startSession(token: string, remember: boolean): Promise<User> {
  setAuthToken(token);
  try {
    const user = await authApi.getUser();
    if (remember) await tokenStorage.set(token);
    else await tokenStorage.clear();
    return user;
  } catch (e) {
    setAuthToken(null);
    throw e;
  }
}

/** Clears every trace of the session locally. Safe to call more than once. */
export async function clearSession(): Promise<void> {
  setAuthToken(null);
  clearResourceCache();
  try { await tokenStorage.clear(); } catch { /* nothing stored */ }
}

/** Revokes the token on the server (best effort — sign-out must work offline), then clears locally. */
export async function endSession(): Promise<void> {
  try { await authApi.logout(); } catch { /* offline or already revoked */ }
  await clearSession();
}
