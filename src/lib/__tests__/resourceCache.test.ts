/// <reference types="jest" />
import { clearResourceCache, loadResource, snapshotFor, type Snapshot } from '../resourceCache';

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
const flush = () => new Promise(r => setTimeout(r, 0));
const never = () => new Promise<never>(() => {});

/** Stands in for the hook: one subscription at a time, cancelled when the key changes. */
function screen() {
  const seen: Snapshot[] = [];
  let cancel = () => {};
  return {
    seen,
    last: () => seen.at(-1),
    show(key: string, load: () => Promise<unknown>, force = false) {
      cancel();
      cancel = loadResource(key, load, s => seen.push(s), force);
    },
  };
}

beforeEach(() => clearResourceCache());
afterEach(() => jest.restoreAllMocks());

describe('question key changes (M1)', () => {
  it('shows loading, not the previous question, while the next one loads', async () => {
    const t = screen();
    t.show('q:1', async () => 'question one');
    await flush();
    t.show('q:2', never);
    expect(t.last()).toEqual({ key: 'q:2', data: undefined, loading: true });
    expect(snapshotFor('q:2')).toEqual({ key: 'q:2', loading: true });
  });

  it('reports a failed load as an error, with no data left over from the previous question', async () => {
    const t = screen();
    t.show('q:1', async () => 'question one');
    await flush();
    t.show('q:2', async () => { throw new Error('offline'); });
    await flush();
    expect(t.last()).toMatchObject({ key: 'q:2', loading: false, error: new Error('offline') });
    expect(t.last()?.data).toBeUndefined();
  });

  it('ignores a slow response for a question the student has left', async () => {
    const t = screen();
    const first = deferred<string>();
    const second = deferred<string>();
    t.show('q:1', () => first.promise);
    t.show('q:2', () => second.promise);
    second.resolve('question two');
    await flush();
    first.resolve('question one');
    await flush();
    expect(t.last()).toMatchObject({ key: 'q:2', data: 'question two' });
    expect(t.seen.filter(s => s.data === 'question one')).toEqual([]);
  });

  it('keeps the newest result when two requests for one key finish out of order', async () => {
    const t = screen();
    const old = deferred<string>();
    t.show('q:1', () => old.promise);
    t.show('q:1', async () => 'new', true);
    await flush();
    old.resolve('old');
    await flush();
    expect(t.last()?.data).toBe('new');
    expect(snapshotFor('q:1').data).toBe('new');
  });
});

describe('caching', () => {
  it('serves a fresh value without a request, and reloads on retry', async () => {
    const load = jest.fn(async () => 'v1');
    const t = screen();
    t.show('k', load);
    await flush();
    t.show('k', load);
    expect(load).toHaveBeenCalledTimes(1);
    t.show('k', load, true);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('keeps data on screen while the same key refreshes, even if the refresh fails', async () => {
    const t = screen();
    t.show('k', async () => 'v1');
    await flush();
    t.show('k', async () => { throw new Error('offline'); }, true);
    expect(t.last()).toEqual({ key: 'k', data: 'v1', loading: true });
    await flush();
    expect(t.last()).toMatchObject({ data: 'v1', loading: false });
  });

  it('marks an old cached value as refreshing', async () => {
    const t = screen();
    t.show('k', async () => 'v1');
    await flush();
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 6 * 60 * 1000);
    expect(snapshotFor('k')).toEqual({ key: 'k', data: 'v1', loading: true });
  });

  it('does not cache a response that arrives after sign-out cleared the cache', async () => {
    const pending = deferred<string>();
    screen().show('k', () => pending.promise);
    clearResourceCache();
    pending.resolve('previous student');
    await flush();
    expect(snapshotFor('k')).toEqual({ key: 'k', loading: true });
  });
});
