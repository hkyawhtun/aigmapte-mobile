/**
 * AIGMA marking guide — copied verbatim from the live website's /marking page
 * (aigmapte.com main bundle, Nov 2026). It is AIGMA's estimate of how many marks each task
 * contributes to each communicative skill; Pearson does not publish exact weightings.
 * When the website table changes, update this file (no API serves it today).
 */
export type MarkingSkill = 'speaking' | 'reading' | 'writing' | 'listening';

export type MarkingRow = {
  task: string;
  marks: Record<MarkingSkill, number>;
  totalMark: number;
  /** Typical number of questions in one test, e.g. "6-7". */
  questions: string;
  scorePerQuestion: number;
};

const row = (task: string, speaking: number, reading: number, writing: number, listening: number, totalMark: number, questions: string, scorePerQuestion: number | string): MarkingRow =>
  ({ task, marks: { speaking, reading, writing, listening }, totalMark, questions, scorePerQuestion: Number(scorePerQuestion) });

export const MARKING: MarkingRow[] = [
  row('Read Aloud', 8.46, 0, 0, 0, 8.46, '6-7', 15),
  row('Repeat Sentence', 14.04, 0, 0, 15.03, 29.07, '10-12', 13),
  row('Describe Image', 28.17, 0, 0, 0, 28.17, '5-6', 16),
  row('Retell Lecture', 11.25, 0, 0, 11.97, 23.22, '2-3', 15),
  row('Answer Short Questions', 0, 0, 0, 3.78, 3.78, '5-6', 1),
  row('Summarize Group Discussion', 16.92, 0, 0, 18, 34.92, '2-3', 16),
  row('Respond to a Situation', 11.25, 0, 0, 0, 11.25, '2-3', 16),
  row('Summarize Written Text', 0, 20.25, 24.93, 0, 45.18, '2', 9),
  row('Write Essay', 0, 0, 27.72, 0, 27.72, '1', 26),
  row('Fill in the Blank (Dropdown)', 0, 24.75, 0, 0, 24.75, '5-6', 6),
  row('R Multiple Answers', 0, 4.5, 0, 0, 4.5, '2-3', 2),
  row('Re-order Paragraphs', 0, 7.92, 0, 0, 7.92, '2-3', 4),
  row('R Fill in the Blank', 0, 16.92, 0, 0, 16.92, '4-5', 5),
  row('R Single Answer', 0, 2.25, 0, 0, 2.25, '2-3', 1),
  row('Summarized Spoken Text', 0, 0, 16.65, 9, 25.65, '1', 12),
  row('L Multiple Answers', 0, 0, 0, 2.97, 2.97, '2-3', 2),
  row('L Fill in the Blank', 0, 0, 0, 6.75, 6.75, '2-3', 5),
  row('Highlight Correct Summary', 0, 2.25, 0, 1.53, 3.78, '2-3', 1),
  row('L Single Answer', 0, 0, 0, 1.53, 1.53, '2-3', 1),
  row('Select Missing Word', 0, 0, 0, 0.72, 0.72, '1-2', 1),
  row('Write From Dictation', 0, 0, 20.79, 11.25, 32.04, '3-4', 12),
  row('Highlight Incorrect Word', 0, 11.25, 0, 7.47, 18.72, '2-3', 6),
];

/** "Final Mark" row of the website table. */
export const MARKING_TOTALS: Record<MarkingSkill, number> & { total: number } =
  { speaking: 90.09, reading: 90.09, writing: 90.09, listening: 90, total: 360.27 };
