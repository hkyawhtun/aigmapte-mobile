/**
 * Small runtime guards for API boundaries (no schema library installed yet — replace with Zod
 * when it is added). The AIGMA API mixes numbers and numeric strings, and sometimes stores the
 * literal string "undefined", so these coerce and clean values.
 */
export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function record(v: unknown): Record<string, unknown> {
  if (!isRecord(v)) throw new Error('Expected object');
  return v;
}

export function array(v: unknown): unknown[] {
  if (!Array.isArray(v)) throw new Error('Expected array');
  return v;
}

/** Required number; accepts numeric strings. */
export function num(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  if (!Number.isFinite(n)) throw new Error('Expected number');
  return n;
}

/** Required non-empty string. */
export function str(v: unknown): string {
  const s = optStr(v);
  if (s === undefined) throw new Error('Expected string');
  return s;
}

/** Optional string: null, empty, "null" and "undefined" become undefined. */
export function optStr(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  return s === '' || s === 'undefined' || s === 'null' ? undefined : s;
}

/** Boolean-ish flags stored as 1/0, "1"/"0" or booleans. */
export const flag = (v: unknown): boolean => v === true || v === 1 || v === '1';

/** Parses each item, dropping (not failing on) malformed rows. */
export function each<T>(v: unknown, parse: (item: unknown) => T): T[] {
  return array(v).flatMap(item => { try { return [parse(item)]; } catch { return []; } });
}
