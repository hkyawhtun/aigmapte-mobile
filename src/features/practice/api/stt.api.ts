/**
 * AIGMA Python speech-to-text service — the one the website uses (verified Nov 2026 with real requests).
 *
 *   POST {EXPO_PUBLIC_STT_URL}/transcribe   multipart, field `audio` (the recording)   no auth
 *     200 { "text": "lower case words without punctuation" }   silence → "" or " "
 *     400 { "error": "No audio file provided" }
 *     500 HTML page                                                file it cannot decode
 *
 * XMLHttpRequest (not fetch) because React Native reports upload progress only through it.
 */
import { ApiError } from '../../../api/http';
import { env } from '../../../lib/env';

/** 40 s of speech takes the service ~10–30 s; allow for a slow mobile upload on top. */
const TIMEOUT_MS = 120_000;

export const STT_MESSAGES = {
  offline: 'You appear to be offline. Check your internet connection and try again.',
  timeout: 'Speech-to-text is taking too long. Please try again.',
  unreadable: 'We couldn’t process your recording. Please record your answer again.',
  server: 'The speech-to-text service is unavailable right now. Please try again in a moment.',
  invalid: 'Unexpected response from the speech-to-text service.',
} as const;

const mimeOf = (uri: string) => (/\.wav$/i.test(uri) ? 'audio/wav' : /\.caf$/i.test(uri) ? 'audio/x-caf' : /\.webm$/i.test(uri) ? 'audio/webm' : 'audio/mp4');

/** `{ text }` → transcript (trimmed; whitespace-only means nothing was heard). Exported for tests. */
export function parseTranscript(raw: string): string {
  let body: unknown;
  try { body = JSON.parse(raw); } catch { throw new ApiError('invalid', STT_MESSAGES.invalid); }
  const text = typeof body === 'object' && body !== null ? (body as { text?: unknown }).text : undefined;
  if (typeof text !== 'string') throw new ApiError('invalid', STT_MESSAGES.invalid);
  return text.replace(/\s+/g, ' ').trim();
}

export type TranscribeOptions = {
  /** 0–1 share of the recording uploaded so far. */
  onProgress?: (fraction: number) => void;
  timeoutMs?: number;
};

export const sttApi = {
  /** Uploads a local recording and resolves the recognised text ('' when nothing was heard). */
  transcribe(uri: string, { onProgress, timeoutMs = TIMEOUT_MS }: TranscribeOptions = {}): Promise<string> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${env.sttUrl}/transcribe`);
      xhr.timeout = timeoutMs;
      xhr.setRequestHeader('Accept', 'application/json');
      if (onProgress) {
        xhr.upload.onprogress = e => { if (e.lengthComputable && e.total > 0) onProgress(Math.min(1, e.loaded / e.total)); };
      }
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try { resolve(parseTranscript(xhr.responseText)); } catch (e) { reject(e); }
          return;
        }
        // 400 = no/empty file, 5xx = the service could not decode it or is down.
        const message = xhr.status === 400 || xhr.status === 415 || xhr.status === 500 ? STT_MESSAGES.unreadable : STT_MESSAGES.server;
        reject(new ApiError('http', message, xhr.status));
      };
      xhr.onerror = () => reject(new ApiError('network', STT_MESSAGES.offline));
      xhr.ontimeout = () => reject(new ApiError('timeout', STT_MESSAGES.timeout));

      const form = new FormData();
      const ext = uri.split('.').pop()?.toLowerCase() ?? 'm4a';
      // React Native's FormData streams `{ uri, name, type }` files; the DOM typings don't model it.
      form.append('audio', { uri, name: `audio.${ext}`, type: mimeOf(uri) } as unknown as Blob, `audio.${ext}`);
      xhr.send(form);
    });
  },
};
