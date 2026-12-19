/// <reference types="jest" />
import { MESSAGES, RECORDING_OPTIONS, beginRecording, finishRecording, isRecordingFailure, isScorable, type AudioSession, type RecorderLike } from '../speech/recording';

function fakeRecorder(over: { uri?: string | null; durationMillis?: number; prepareThrows?: boolean; stopThrows?: boolean } = {}) {
  const calls: string[] = [];
  const recorder: RecorderLike = {
    prepareToRecordAsync: async () => { if (over.prepareThrows) throw new Error('busy'); calls.push('prepare'); },
    record: () => { calls.push('record'); },
    stop: async () => { if (over.stopThrows) throw new Error('stop failed'); calls.push('stop'); },
    get uri() { return over.uri === undefined ? 'file:///cache/recording.m4a' : over.uri; },
    getStatus: () => ({ durationMillis: over.durationMillis ?? 0 }),
  };
  return { recorder, calls };
}
function fakeSession(granted = true) {
  const calls: string[] = [];
  const session: AudioSession = {
    requestPermission: async () => { calls.push('permission'); return { granted }; },
    enableRecording: async on => { calls.push(`recording:${on}`); },
  };
  return { session, calls };
}

describe('beginRecording (recording start)', () => {
  it('asks for the microphone, enables recording mode, then records', async () => {
    const r = fakeRecorder();
    const s = fakeSession();
    await expect(beginRecording(r.recorder, s.session)).resolves.toBeNull();
    expect(s.calls).toEqual(['permission', 'recording:true']);
    expect(r.calls).toEqual(['prepare', 'record']);
  });

  it('reports permission denied without touching the microphone', async () => {
    const r = fakeRecorder();
    await expect(beginRecording(r.recorder, fakeSession(false).session)).resolves.toEqual({ message: MESSAGES.permission, permission: true });
    expect(r.calls).toEqual([]);
  });

  it('turns a microphone failure into a friendly error instead of throwing', async () => {
    const r = fakeRecorder({ prepareThrows: true });
    await expect(beginRecording(r.recorder, fakeSession().session)).resolves.toEqual({ message: MESSAGES.start, permission: false });
  });
});

describe('finishRecording (recording stop)', () => {
  it('returns the file and the recorder-measured duration', async () => {
    const r = fakeRecorder({ durationMillis: 12_400 });
    await expect(finishRecording(r.recorder, 0, () => 99_000)).resolves.toEqual({ uri: 'file:///cache/recording.m4a', durationSec: 12 });
    expect(r.calls).toEqual(['stop']);
  });

  it('falls back to wall time when the recorder reports no duration', async () => {
    const r = fakeRecorder({ durationMillis: 0 });
    await expect(finishRecording(r.recorder, 1_000, () => 41_000)).resolves.toEqual({ uri: 'file:///cache/recording.m4a', durationSec: 40 });
  });

  it('never returns an invalid recording (no file, zero length, stop failed)', async () => {
    for (const r of [fakeRecorder({ uri: null, durationMillis: 5000 }), fakeRecorder({ durationMillis: 300 }), fakeRecorder({ stopThrows: true, durationMillis: 5000 })]) {
      const result = await finishRecording(r.recorder, 0, () => 300);
      expect(isRecordingFailure(result)).toBe(true);
    }
  });
});

describe('recording format and scorable answers', () => {
  it('records 16 kHz mono: WAV on iOS, AAC/M4A on Android', () => {
    expect(RECORDING_OPTIONS).toMatchObject({ sampleRate: 16000, numberOfChannels: 1 });
    expect(RECORDING_OPTIONS.ios).toMatchObject({ extension: '.wav', sampleRate: 16000 });
    expect(RECORDING_OPTIONS.android).toMatchObject({ extension: '.m4a', outputFormat: 'mpeg4', audioEncoder: 'aac' });
  });

  it('only scores answers with words and a real duration', () => {
    expect(isScorable({ transcript: 'hello', durationSec: 3, wordTimesMs: [] })).toBe(true);
    expect(isScorable({ transcript: ' ', durationSec: 3, wordTimesMs: [] })).toBe(false);
    expect(isScorable({ transcript: 'hello', durationSec: 0, wordTimesMs: [] })).toBe(false);
  });
});
