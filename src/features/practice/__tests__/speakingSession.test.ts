/// <reference types="jest" />
import { busyReason, leaveWarning, prepCanRun, questionNav, recorderPhase, resultActions } from '../hooks/speakingSession';

describe('recorderPhase', () => {
  it('walks prep → starting → recording → finishing', () => {
    expect(recorderPhase('idle', 'idle', false)).toBe('prep');
    expect(recorderPhase('idle', 'idle', true)).toBe('starting'); // the tone
    expect(recorderPhase('starting', 'idle', false)).toBe('starting');
    expect(recorderPhase('recording', 'idle', false)).toBe('recording');
    expect(recorderPhase('finishing', 'idle', false)).toBe('finishing');
    expect(recorderPhase('done', 'saving', false)).toBe('finishing'); // scoring + upload
  });

  it('hides the recorder once there is a result or message', () => {
    expect(recorderPhase('done', 'saved', false)).toBeNull();
    expect(recorderPhase('done', 'empty', false)).toBeNull();
  });

  it('shows the scoring state while the recording is transcribed', () => {
    expect(recorderPhase('done', 'transcribing', false)).toBe('finishing');
  });
});

describe('leaving and navigation', () => {
  it('leaves freely before recording and after a saved result', () => {
    expect(leaveWarning(busyReason('idle', 'idle', false))).toBeNull();
    expect(leaveWarning(busyReason('done', 'saved', false))).toBeNull();
  });

  it('asks before discarding a recording', () => {
    expect(leaveWarning(busyReason('recording', 'idle', false))).toMatchObject({ title: 'Stop recording?', canLeave: true });
    expect(busyReason('idle', 'idle', true)).toBe('recording'); // during the tone
  });

  it('does not let the student leave while the answer is transcribed or saved', () => {
    expect(leaveWarning(busyReason('done', 'transcribing', false))).toMatchObject({ canLeave: false });
    expect(leaveWarning(busyReason('done', 'saving', false))).toMatchObject({ canLeave: false });
    expect(busyReason('finishing', 'idle', false)).toBe('saving');
  });

  it('warns before losing an unsaved (already spent) score', () => {
    expect(leaveWarning(busyReason('done', 'unsaved', false))).toMatchObject({ title: 'Score not saved', canLeave: true });
  });

  it('offers previous/next questions only when nothing would be lost', () => {
    expect(questionNav(3, 334, null)).toEqual({ prev: 2, next: 4 });
    expect(questionNav(1, 1, null)).toEqual({ prev: undefined, next: undefined });
    expect(questionNav(3, 334, 'recording')).toEqual({ prev: undefined, next: undefined });
    expect(questionNav(3, 334, 'saving')).toEqual({ prev: undefined, next: undefined });
    expect(questionNav(3, 334, 'unsaved')).toEqual({ prev: undefined, next: undefined });
  });

  it('offers only retry or discard for an unsaved result, never Try again / Next question', () => {
    expect(resultActions('unsaved')).toBe('retry-or-discard');
    for (const s of ['saved', 'empty', 'blocked'] as const) expect(resultActions(s)).toBe('again-or-next');
    for (const s of ['idle', 'transcribing', 'saving', 'failed'] as const) expect(resultActions(s)).toBeNull();
  });
});

describe('audio prompt stages (rs, rl, asq, rts, sgd)', () => {
  it('loads, counts down, plays, then prepares', () => {
    expect(recorderPhase('idle', 'idle', false, 'loading')).toBe('audio-loading');
    expect(recorderPhase('idle', 'idle', false, 'ready')).toBe('audio-countdown');
    expect(recorderPhase('idle', 'idle', false, 'playing')).toBe('audio-playing');
    expect(recorderPhase('idle', 'idle', false, 'ended')).toBe('prep');
  });

  it('starts preparation only after the audio has finished', () => {
    expect(prepCanRun('none')).toBe(true);
    expect(prepCanRun('ended')).toBe(true);
    for (const stage of ['loading', 'ready', 'playing', 'error'] as const) expect(prepCanRun(stage)).toBe(false);
  });

  it('hides the panel when the audio failed to load (a retry banner shows instead)', () => {
    expect(recorderPhase('idle', 'idle', false, 'error')).toBeNull();
  });
});
