/// <reference types="jest" />
/**
 * Runs before every test file (package.json → jest.setupFiles).
 * Tests must never reach a real server: pin both services to reserved, non-resolvable hosts
 * (RFC 2606 `.invalid`), and fail any request a test did not mock.
 */
process.env.EXPO_PUBLIC_API_URL = 'https://api.test.invalid';
process.env.EXPO_PUBLIC_STT_URL = 'https://stt.test.invalid';
delete process.env.EXPO_PUBLIC_APP_ENV;

const unmocked = (target: string) => new Error(`Unmocked network request in a test: ${target}. Mock it (e.g. mockFetch()).`);

globalThis.fetch = (async (input: RequestInfo | URL) => {
  throw unmocked(String(input));
}) as typeof fetch;

globalThis.XMLHttpRequest = class {
  open(_method: string, url: string) { throw unmocked(url); }
} as unknown as typeof XMLHttpRequest;

globalThis.WebSocket = class {
  constructor(url: string) { throw unmocked(url); }
} as unknown as typeof WebSocket;
