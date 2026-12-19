import { env } from '../lib/env';

/**
 * Central HTTP client for the AIGMA Laravel API (interim `fetch` implementation — swap for the
 * shared Axios instance when it is installed; keep `request`/`getData` signatures).
 *
 * Normalises every failure into `ApiError`:
 *   - HTTP 200 with `{ status: 0 }`          → 'api' (or 'validation' when `errors` is present)
 *   - HTTP 422 / `errors` object             → 'validation' with `fieldErrors`
 *   - HTTP 401                               → 'unauthorized' (expires the session only if a token was sent)
 *   - HTTP 403 / 429 / other non-2xx         → 'forbidden' / 'throttled' / 'http'
 *   - fetch rejects / aborts                 → 'network' / 'timeout'
 * Server `developer_message` fields are never surfaced, and nothing here logs bodies or headers.
 */
export type ApiErrorKind = 'network' | 'timeout' | 'unauthorized' | 'forbidden' | 'validation' | 'throttled' | 'api' | 'http' | 'invalid';

export class ApiError extends Error {
  constructor(
    public kind: ApiErrorKind,
    message: string,
    public httpStatus?: number,
    public fieldErrors?: Record<string, string[]>,
    /** The envelope's own `status` when it was not 1 (some endpoints use 2, 3, 4… as business codes). */
    public apiStatus?: number,
  ) {
    super(message);
  }
}

export type ApiBody = Record<string, unknown>;

const TIMEOUT_MS = 15000;
const GENERIC = 'Something went wrong. Please try again.';
/** Backend catch-all messages that mean nothing to a student. */
const UNHELPFUL = new Set(['Exception Error!', 'Server Error', 'Validation Failed!']);

const isRecord = (v: unknown): v is ApiBody => typeof v === 'object' && v !== null && !Array.isArray(v);

// ── Session hooks (set by the auth feature; kept here so the client has no feature imports) ──
let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAuthToken = (token: string | null): void => { authToken = token; };
export const setUnauthorizedHandler = (handler: (() => void) | null): void => { onUnauthorized = handler; };

function fieldErrorsOf(body: ApiBody): Record<string, string[]> | undefined {
  if (!isRecord(body.errors)) return undefined;
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(body.errors)) {
    const list = (Array.isArray(value) ? value : [value]).filter((m): m is string => typeof m === 'string');
    if (list.length) out[key] = list;
  }
  return Object.keys(out).length ? out : undefined;
}

function messageOf(body: ApiBody, fallback: string): string {
  const m = typeof body.message === 'string' ? body.message.trim() : '';
  return m && !UNHELPFUL.has(m) ? m : fallback;
}

type RequestOptions = {
  method?: 'GET' | 'POST';
  body?: Record<string, unknown>;
  /** Multipart body (file uploads). Mutually exclusive with `body`; fetch sets the boundary header. */
  form?: FormData;
  /** Attach the Bearer token. Public auth endpoints (login, register…) must not. */
  auth?: boolean;
  /** Override the default 15 s timeout (uploads). */
  timeoutMs?: number;
};

/**
 * Call `path` relative to the backend root (`api/…` or `admin/…`) and return the envelope
 * when it reports `status: 1`. Throws `ApiError` otherwise.
 */
export async function request(path: string, { method = 'GET', body, form, auth = false, timeoutMs = TIMEOUT_MS }: RequestOptions = {}): Promise<ApiBody> {
  const token = auth ? authToken : null;
  if (auth && !token) throw new ApiError('unauthorized', 'Your session has expired. Please sign in again.', 401);

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(`${env.backendUrl}/${path.replace(/^\/+/, '')}`, {
      method, headers, body: form ?? (body ? JSON.stringify(body) : undefined), signal: controller.signal,
    });
  } catch {
    throw controller.signal.aborted
      ? new ApiError('timeout', 'The server took too long to respond. Please try again.')
      : new ApiError('network', 'You appear to be offline. Check your internet connection and try again.');
  } finally {
    clearTimeout(timer);
  }

  let parsed: unknown = null;
  try { parsed = await res.json(); } catch { /* non-JSON (e.g. HTML error page) — handled below */ }
  const data: ApiBody = isRecord(parsed) ? parsed : {};

  if (res.status === 401) {
    if (token) {
      onUnauthorized?.();
      throw new ApiError('unauthorized', 'Your session has expired. Please sign in again.', 401);
    }
    throw new ApiError('unauthorized', messageOf(data, 'Not authorised.'), 401);
  }
  const fieldErrors = fieldErrorsOf(data);
  if (res.status === 422 || fieldErrors) {
    const first = fieldErrors ? Object.values(fieldErrors)[0]?.[0] : undefined;
    throw new ApiError('validation', first ?? messageOf(data, 'Please check your details and try again.'), res.status, fieldErrors);
  }
  if (res.status === 403) throw new ApiError('forbidden', messageOf(data, 'You do not have access to this.'), 403);
  if (res.status === 429) throw new ApiError('throttled', 'Too many attempts. Please wait a minute and try again.', 429);
  if (!res.ok) throw new ApiError('http', messageOf(data, GENERIC), res.status);
  if (!isRecord(parsed)) throw new ApiError('invalid', 'Unexpected response from the server.', res.status);
  if (data.status !== 1) {
    throw new ApiError('api', messageOf(data, GENERIC), res.status, undefined, typeof data.status === 'number' ? data.status : undefined);
  }
  return data;
}

/**
 * GET a public `api/` endpoint and return the envelope's `data`, validated by `parse`.
 * `parse` must throw (see the guards in `api/guards.ts`) when the shape is wrong.
 */
export async function getData<T>(path: string, parse: (data: unknown) => T): Promise<T> {
  const body = await request(`api/${path.replace(/^\/+/, '')}`);
  try { return parse(body.data); } catch { throw new ApiError('invalid', 'Unexpected response from the server.'); }
}
