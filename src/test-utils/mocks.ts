/// <reference types="jest" />
/**
 * Test doubles for the network and the secure keystore. No test may reach the real backend
 * (that would create accounts and send real verification emails).
 */
export type Call = { url: string; method: string; headers: Record<string, string>; body: Record<string, unknown> | undefined; /** Non-JSON bodies (e.g. FormData) as sent. */ raw: unknown };
type Reply = { status: number; body: unknown } | 'offline';

/** Replies are consumed in order; every request is recorded in `calls`. */
export function mockFetch(...replies: Reply[]): { calls: Call[] } {
  const calls: Call[] = [];
  const queue = [...replies];
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({
      url: String(input),
      method: init?.method ?? 'GET',
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : undefined,
      raw: init?.body,
    });
    const next = queue.shift();
    if (!next) throw new Error(`Unexpected request: ${String(input)}`);
    if (next === 'offline') throw new TypeError('Network request failed');
    return { status: next.status, ok: next.status >= 200 && next.status < 300, json: async () => next.body } as Response;
  }) as typeof fetch;
  return { calls };
}

// `mock` prefix lets the hoisted jest.mock factory reference it.
export const mockSecureStore = new Map<string, string>();
export const secureStore = mockSecureStore;

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK: 'AFTER_FIRST_UNLOCK',
  getItemAsync: jest.fn(async (k: string) => mockSecureStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => { mockSecureStore.set(k, v); }),
  deleteItemAsync: jest.fn(async (k: string) => { mockSecureStore.delete(k); }),
}));
