/// <reference types="jest" />
import { mockFetch } from '../../../test-utils/mocks';
import { setAuthToken } from '../../../api/http';
import { env } from '../../../lib/env';
import { parseProgress, practiceApi } from '../api/practice.api';

afterEach(() => setAuthToken(null));

describe('parseProgress', () => {
  it('maps question and practised counts per category, summing duplicate score rows', () => {
    const out = parseProgress({
      status: 1,
      post_count: [{ category: 'ra', c_count: 120 }, { category: 'wfd', c_count: '80' }],
      user_count: [{ category: 'ra', s_count: 4 }, { category: 'wfd', s_count: '2' }, { category: 'wfd', s_count: 1 }],
    });
    expect(out).toEqual({ ra: { total: 120, practised: 4 }, wfd: { total: 80, practised: 3 } });
  });

  it('skips unknown categories and malformed rows', () => {
    const out = parseProgress({
      post_count: [{ category: 'zzz', c_count: 5 }, { category: 'rs' }, null, { category: 'di', c_count: 7 }],
      user_count: [],
    });
    expect(out).toEqual({ di: { total: 7, practised: 0 } });
  });

  it('rejects a response without post_count', () => {
    expect(() => parseProgress({ status: 1 })).toThrow();
  });
});

describe('practiceApi.progress', () => {
  it('calls admin/student_status/{id} with the Bearer token', async () => {
    setAuthToken('tok');
    const { calls } = mockFetch({ status: 200, body: { status: 1, post_count: [{ category: 'ra', c_count: 3 }], user_count: [] } });
    await expect(practiceApi.progress('42')).resolves.toEqual({ ra: { total: 3, practised: 0 } });
    expect(calls[0]?.url).toBe(`${env.backendUrl}/admin/student_status/42`);
    expect(calls[0]?.headers.Authorization).toBe('Bearer tok');
  });

  it('turns a malformed body into a friendly error', async () => {
    setAuthToken('tok');
    mockFetch({ status: 200, body: { status: 1, post_count: 'nope' } });
    await expect(practiceApi.progress('42')).rejects.toThrow('Unexpected response from the server.');
  });
});
