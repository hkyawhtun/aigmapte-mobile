/// <reference types="jest" />
import { ApiError } from '../../../api/http';
import { env } from '../../../lib/env';
import { STT_MESSAGES, parseTranscript, sttApi } from '../api/stt.api';

type Part = { fieldName: string; uri?: string; name?: string; type?: string };

/** Minimal XMLHttpRequest stand-in: records the request and lets each test decide the outcome. */
class FakeXHR {
  static last: FakeXHR;
  method = ''; url = ''; timeout = 0; status = 0; responseText = '';
  headers: Record<string, string> = {};
  body: unknown;
  upload: { onprogress: ((e: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeout: (() => void) | null = null;
  constructor() { FakeXHR.last = this; }
  open(method: string, url: string) { this.method = method; this.url = url; }
  setRequestHeader(k: string, v: string) { this.headers[k] = v; }
  send(body: unknown) { this.body = body; }
  respond(status: number, text: string) { this.status = status; this.responseText = text; this.onload?.(); }
  parts(): Part[] { return (this.body as { getParts: () => Part[] }).getParts(); }
}

const realXHR = globalThis.XMLHttpRequest;
const realFormData = globalThis.FormData;
beforeAll(() => {
  globalThis.XMLHttpRequest = FakeXHR as unknown as typeof XMLHttpRequest;
  // The app runs on React Native's FormData (streams `{ uri, name, type }` files).
  globalThis.FormData = (jest.requireActual('react-native/Libraries/Network/FormData') as { default: typeof FormData }).default;
});
afterAll(() => { globalThis.XMLHttpRequest = realXHR; globalThis.FormData = realFormData; });

describe('sttApi.transcribe (upload to the Python STT service)', () => {
  it('POSTs the recording as multipart `audio` to {stt}/transcribe and returns the text', async () => {
    const done = sttApi.transcribe('file:///cache/answer.m4a');
    const xhr = FakeXHR.last;
    expect(xhr.method).toBe('POST');
    expect(xhr.url).toBe(`${env.sttUrl}/transcribe`);
    expect(xhr.url).toBe('https://stt.test.invalid/transcribe');
    expect(xhr.parts()).toEqual([expect.objectContaining({ fieldName: 'audio', uri: 'file:///cache/answer.m4a', name: 'audio.m4a', type: 'audio/mp4' })]);
    xhr.respond(200, '{"text":"invaders pirates warriors"}');
    await expect(done).resolves.toBe('invaders pirates warriors');
  });

  it('sends iOS WAV recordings as audio/wav', () => {
    void sttApi.transcribe('file:///cache/answer.wav').catch(() => {});
    expect(JSON.stringify(FakeXHR.last.parts()[0])).toContain('audio/wav');
  });

  it('reports upload progress', async () => {
    const progress: number[] = [];
    const done = sttApi.transcribe('file:///a.m4a', { onProgress: p => progress.push(p) });
    const xhr = FakeXHR.last;
    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 25, total: 100 });
    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 100, total: 100 });
    xhr.respond(200, '{"text":"hi"}');
    await done;
    expect(progress).toEqual([0.25, 1]);
  });

  it('treats the whitespace-only reply to silence as nothing heard', async () => {
    const done = sttApi.transcribe('file:///a.m4a');
    FakeXHR.last.respond(200, '{"text":" "}');
    await expect(done).resolves.toBe('');
  });

  it('maps a file the service cannot read (HTML 500) and a missing file (400) to "record again"', async () => {
    for (const [status, body] of [[500, '<!doctype html><title>500 Internal Server Error</title>'], [400, '{"error":"No audio file provided"}']] as const) {
      const done = sttApi.transcribe('file:///a.m4a');
      FakeXHR.last.respond(status, body);
      await expect(done).rejects.toMatchObject({ kind: 'http', message: STT_MESSAGES.unreadable, httpStatus: status });
    }
  });

  it('maps an unavailable service (502/503) to a try-later message', async () => {
    const done = sttApi.transcribe('file:///a.m4a');
    FakeXHR.last.respond(503, 'Service Unavailable');
    await expect(done).rejects.toMatchObject({ message: STT_MESSAGES.server });
  });

  it('reports offline and timeout as retryable errors', async () => {
    const offline = sttApi.transcribe('file:///a.m4a');
    FakeXHR.last.onerror?.();
    await expect(offline).rejects.toMatchObject({ kind: 'network', message: STT_MESSAGES.offline });

    const slow = sttApi.transcribe('file:///a.m4a', { timeoutMs: 5000 });
    expect(FakeXHR.last.timeout).toBe(5000);
    FakeXHR.last.ontimeout?.();
    await expect(slow).rejects.toMatchObject({ kind: 'timeout', message: STT_MESSAGES.timeout });
  });
});

describe('parseTranscript', () => {
  it('trims and collapses whitespace', () => {
    expect(parseTranscript('{"text":"  the   history book "}')).toBe('the history book');
  });

  it('rejects anything that is not { text: string }', () => {
    for (const raw of ['not json', '{"error":"x"}', '{"text":42}', 'null']) {
      expect(() => parseTranscript(raw)).toThrow(ApiError);
    }
  });
});
