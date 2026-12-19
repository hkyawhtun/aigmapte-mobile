import { useCallback, useEffect, useRef, useState } from 'react';
import { useResource, type Resource } from '../../../lib/useResource';
import { useAuth } from '../../auth';
import { speakingApi, storedAsCore, type AttemptPage, type Quota, type QuestionPage, type SpeakingQuestion } from '../api/speaking.api';
import type { SpeakingCategory } from '../scoring/speaking';
import type { RecordedAnswer } from '../speech/recording';
import { sttApi } from '../api/stt.api';
import { OFFLINE, createSubmitter, type SubmitContext, type SubmitState, type Submitter } from './attemptSubmitter';

/** Keys for `useResource` (swap for a TanStack Query key factory when it is installed). */
export const speakingKeys = {
  question: (c: SpeakingCategory, page: number) => `practice:speaking:${c}:q:${page}`,
  quota: (userId: string) => `practice:quota:${userId}`,
  attempts: (c: SpeakingCategory, userId: string, questionId: number, core: boolean) => `practice:speaking:${c}:attempts:${userId}:${questionId}:${core}`,
};

/** One question by 1-based page. `null` data = no active questions in this category. */
export function useSpeakingQuestion(category: SpeakingCategory, page: number): Resource<QuestionPage | null> {
  return useResource(speakingKeys.question(category, page), () => speakingApi.question(category, page));
}

/** Non-spending quota check so the student learns about plan problems before recording. */
export function useScoringQuota(category: SpeakingCategory, questionId: number | undefined): Resource<Quota> {
  const userId = useAuth().user?.id;
  return useResource(userId && questionId ? speakingKeys.quota(userId) : 'practice:quota:none', () => userId && questionId
    ? speakingApi.quota(userId, category, questionId, false)
    : Promise.reject(new Error(OFFLINE)));
}

export function useAttempts(category: SpeakingCategory, questionId: number | undefined): Resource<AttemptPage> {
  const { user, profile } = useAuth();
  const core = storedAsCore(category, profile?.exam === 'core');
  const userId = user?.id;
  return useResource(userId && questionId ? speakingKeys.attempts(category, userId, questionId, core) : 'practice:attempts:none', () => userId && questionId
    ? speakingApi.history(userId, questionId, core)
    : Promise.reject(new Error(OFFLINE)));
}

export type { SubmitState } from './attemptSubmitter';

/**
 * Transcribe (Python STT) → spend one practice score → score on the device → save with the recording (see `attemptSubmitter`).
 * The submitter is created once and reads the current question/user when it runs.
 */
export function useSubmitAttempt(category: SpeakingCategory, question: SpeakingQuestion | undefined, onSaved?: () => void): {
  state: SubmitState;
  submit: (recording: RecordedAnswer) => void;
  reset: () => void;
} {
  const { user, profile } = useAuth();
  const [state, setState] = useState<SubmitState>({ status: 'idle' });
  const ctx = useRef<SubmitContext>({ category, question, userId: user?.id, pteCore: profile?.exam === 'core' });
  ctx.current = { category, question, userId: user?.id, pteCore: profile?.exam === 'core' };
  const saved = useRef(onSaved);
  saved.current = onSaved;

  const submitter = useRef<Submitter | null>(null);
  submitter.current ??= createSubmitter({
    transcribe: (uri, onProgress) => sttApi.transcribe(uri, { onProgress }),
    quota: speakingApi.quota,
    save: speakingApi.save,
  }, () => ctx.current, setState, () => saved.current?.());

  const submit = useCallback((recording: RecordedAnswer) => submitter.current?.submit(recording), []);
  const reset = useCallback(() => submitter.current?.reset(), []);
  // A result that arrives after leaving the screen must not update it.
  useEffect(() => () => submitter.current?.reset(), []);

  return { state, submit, reset };
}
