import { request } from '../../../api/http';
import { array, isRecord, num, str } from '../../../api/guards';
import { TASK_CODES, type TaskCode } from '../tasks';

/** Questions available and distinct questions the student has practised, per category. */
export type TaskProgress = { total: number; practised: number };
export type PracticeProgress = Partial<Record<TaskCode, TaskProgress>>;

const isTaskCode = (v: string): v is TaskCode => TASK_CODES.has(v);

/** Adds `{ category, <field> }` rows into `out`. Malformed rows and unknown categories are skipped. */
function addRows(out: PracticeProgress, rows: unknown, field: 'c_count' | 's_count', key: keyof TaskProgress): void {
  for (const row of array(rows)) {
    if (!isRecord(row)) continue;
    let category: string;
    let n: number;
    try { category = str(row.category); n = num(row[field]); } catch { continue; }
    if (!isTaskCode(category)) continue;
    const cur = out[category] ?? { total: 0, practised: 0 };
    // `user_count` merges two score tables, so a category can appear twice — sum them.
    out[category] = { ...cur, [key]: cur[key] + n };
  }
}

/**
 * `GET admin/student_status/{user_id}` (auth:api) → `{ status: 1, post_count: [{ category, c_count }], user_count: [{ category, s_count }] }`.
 * Note: the backend's `post_count` includes inactive questions.
 */
export function parseProgress(body: Record<string, unknown>): PracticeProgress {
  const out: PracticeProgress = {};
  addRows(out, body.post_count, 'c_count', 'total');
  addRows(out, body.user_count ?? [], 's_count', 'practised');
  return out;
}

export const practiceApi = {
  async progress(userId: string): Promise<PracticeProgress> {
    const body = await request(`admin/student_status/${encodeURIComponent(userId)}`, { auth: true });
    try { return parseProgress(body); } catch { throw new Error('Unexpected response from the server.'); }
  },
};
