/// <reference types="jest" />
import { SPEAKING_TASKS, speakingTask, speakingTaskByTitle } from '../tasks/speaking';

describe('speaking task configs (legacy app + website timings)', () => {
  it('covers all seven PTE speaking tasks', () => {
    expect(SPEAKING_TASKS.map(t => t.code)).toEqual(['ra', 'rs', 'di', 'rl', 'asq', 'rts', 'sgd']);
  });

  it.each([
    ['ra', 'passage', 35, 40],
    ['rs', 'audio', 1, 15],
    ['di', 'image', 25, 40],
    ['rl', 'audio', 10, 40],
    ['asq', 'audio', 1, 10],
    ['rts', 'audio', 10, 40],
    ['sgd', 'audio', 10, 120],
  ] as const)('%s: %s prompt, %is prep, %is answer (Academic)', (code, prompt, prep, rec) => {
    const t = speakingTask(code);
    expect(t.prompt).toBe(prompt);
    expect(t.prepSec(false)).toBe(prep);
    expect(t.recordSec).toBe(rec);
  });

  it('gives Core students 20 s to prepare for Respond to a Situation and calls content "Appropriacy"', () => {
    expect(speakingTask('rts').prepSec(true)).toBe(20);
    expect(speakingTask('rts').contentLabel(true)).toBe('Appropriacy');
    expect(speakingTask('rts').contentLabel(false)).toBe('Content');
  });

  it('plays the tone except for Repeat Sentence and Answer Short Question (website behaviour)', () => {
    expect(SPEAKING_TASKS.filter(t => !t.tone).map(t => t.code)).toEqual(['rs', 'asq']);
  });

  it('flags the Academic-only tasks', () => {
    expect(SPEAKING_TASKS.filter(t => t.academicOnly).map(t => t.code)).toEqual(['rl', 'sgd']);
  });

  it('maps practice-list titles to tasks', () => {
    expect(speakingTaskByTitle('Read Aloud')?.code).toBe('ra');
    expect(speakingTaskByTitle('Retell Lecture')?.code).toBe('rl');
    expect(speakingTaskByTitle('Re-tell Lecture')?.code).toBe('rl');
    expect(speakingTaskByTitle('Summarize Group Discussion')?.code).toBe('sgd');
    expect(speakingTaskByTitle('Essay')).toBeUndefined();
  });
});
