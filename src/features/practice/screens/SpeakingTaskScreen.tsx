import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { StackPage, StateView } from '../../../components/StackPage';
import { createStyles } from '../../../lib/theme';
import { useAuth } from '../../auth';
import { QuotaError, type QuestionPage } from '../api/speaking.api';
import { useAttempts, useScoringQuota, useSpeakingQuestion, useSubmitAttempt } from '../hooks/useSpeaking';
import { DISCARD_WARNING, busyReason, leaveWarning, prepCanRun, questionNav, recorderPhase, resultActions } from '../hooks/speakingSession';
import { speakingTask, type SpeakingTask } from '../tasks/speaking';
import type { SpeakingCategory } from '../scoring/speaking';
import { useAnswerRecorder } from '../speech/useAnswerRecorder';
import { useAppActive } from '../speech/useAppActive';
import { usePromptAudio } from '../speech/usePromptAudio';
import { useCountdown, usePlayBeep } from '../speech/timing';
import { usePlayback } from '../speech/usePlayback';
import { RecorderPanel } from '../components/RecorderPanel';
import { SpeakingPromptCard } from '../components/SpeakingPromptCard';
import { SpeakingResult } from '../components/SpeakingResult';
import { AttemptList } from '../components/AttemptList';
import { ActionButton, Banner, QuestionNav } from '../components/SpeakingControls';

type SpeakingTaskScreenProps = { code: SpeakingCategory; onBack: () => void };

/**
 * Any PTE speaking task, driven by its `SpeakingTask` config:
 * (audio prompt) → prepare → (tone) → record → speech-to-text → on-device score → saved to `admin/scores-ra`.
 */
export function SpeakingTaskScreen({ code, onBack }: SpeakingTaskScreenProps) {
  const task = speakingTask(code);
  const [page, setPage] = useState(1);
  const q = useSpeakingQuestion(code, page);

  const shell = (body: React.ReactNode) => <StackPage title={task.title} over="Speaking" onBack={onBack}>{body}</StackPage>;
  if (q.status === 'loading') return shell(<StateView kind="loading" label="Loading question" />);
  if (q.status === 'error') return shell(<StateView kind="error" message={q.error.message} onRetry={q.retry} />);
  if (!q.data) {
    return shell(<StateView kind="empty" icon={task.icon} title="No questions yet" message={`New ${task.title} questions will appear here as soon as they are published.`} />);
  }
  // Keyed by question: recorder, prompt audio, timers and result never carry over to another one.
  return <QuestionSession key={`${code}:${page}:${q.data.question.id}`} code={code} task={task} loaded={q.data} page={page}
    onPage={setPage} onBack={onBack} onRefresh={q.refresh} refreshing={q.refreshing} />;
}

type QuestionSessionProps = SpeakingTaskScreenProps & {
  task: SpeakingTask;
  loaded: QuestionPage;
  page: number;
  onPage: (page: number) => void;
  onRefresh: () => void;
  refreshing: boolean;
};

/** One question: prompt, timers, recording, scoring and result. */
function QuestionSession({ code, task, loaded, page, onPage, onBack, onRefresh, refreshing }: QuestionSessionProps) {
  const x = useStyles();
  const pteCore = useAuth().profile?.exam === 'core';
  const prepSec = task.prepSec(pteCore);
  const [attemptNo, setAttemptNo] = useState(0);
  const [beeping, setBeeping] = useState(false);

  const question = loaded.question;
  const quota = useScoringQuota(code, question.id);
  const attempts = useAttempts(code, question.id);
  const recorder = useAnswerRecorder();
  const playback = usePlayback();
  const beep = usePlayBeep();
  const appActive = useAppActive();
  const attemptKey = `${question.id}:${attemptNo}`;
  const audio = usePromptAudio(task.prompt === 'audio' ? question.mediaUrl : undefined, attemptKey);

  const refreshAttempts = useRef<() => void>(() => {});
  refreshAttempts.current = attempts.status === 'success' ? attempts.refresh : () => {};
  const onSaved = useCallback(() => refreshAttempts.current(), []);
  const submit = useSubmitAttempt(code, question, onSaved);

  const rec = recorder.state;
  const idle = submit.state.status === 'idle';
  const blocked = quota.status === 'error' && quota.error instanceof QuotaError ? quota.error.message : undefined;
  const ready = appActive && !refreshing && !blocked && idle && rec.status === 'idle' && !beeping;

  // The countdown and the "start now" button can both fire; only the first opens the mic.
  const opening = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const beginRecording = useCallback(async () => {
    if (opening.current || refreshing) return;
    opening.current = true;
    if (task.tone) { setBeeping(true); await beep(); setBeeping(false); }
    // Left during the tone: the mic must not open on a question that is gone.
    if (mounted.current) await recorder.start();
    opening.current = false;
  }, [beep, recorder, refreshing, task.tone]);

  // Timers pause while the app is in the background, so audio never plays and the mic never opens unseen.
  const audioLeft = useCountdown(task.audioDelaySec, ready && audio.stage === 'ready', audio.play, attemptKey);
  const prepLeft = useCountdown(prepSec, ready && prepCanRun(audio.stage), () => void beginRecording(), attemptKey);
  const recLeft = useCountdown(task.recordSec, rec.status === 'recording', () => void recorder.stop(),
    rec.status === 'recording' ? rec.startedAt : 0);

  // A finished recording goes straight to transcription and scoring.
  const submitted = useRef<unknown>(null);
  useEffect(() => {
    if (rec.status !== 'done' || submitted.current === rec.answer) return;
    submitted.current = rec.answer;
    submit.submit(rec.answer);
  }, [rec, submit]);

  const restart = useCallback(() => { recorder.reset(); submit.reset(); setAttemptNo(n => n + 1); }, [recorder, submit]);
  const confirmDiscard = () => Alert.alert(DISCARD_WARNING.title, DISCARD_WARNING.message,
    [{ text: 'Keep', style: 'cancel' }, { text: 'Discard', style: 'destructive', onPress: restart }]);

  // Back (header button and Android back) asks before discarding a recording or an unsaved score.
  const busy = busyReason(rec.status, submit.state.status, beeping);
  const guardedBack = useCallback(() => {
    const w = leaveWarning(busy);
    if (!w) { onBack(); return; }
    Alert.alert(w.title, w.message, w.canLeave
      ? [{ text: 'Stay', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: () => { recorder.reset(); submit.reset(); onBack(); } }]
      : [{ text: 'OK' }]);
  }, [busy, onBack, recorder, submit]);

  const s = submit.state;
  const held = s.status === 'saved' || s.status === 'unsaved' ? s : s.status === 'saving' ? s.retrying : undefined;
  const actions = resultActions(s.status);
  const phase = recorderPhase(rec.status, s.status, beeping, audio.stage);
  const scoringHint = s.status === 'transcribing'
    ? s.progress < 1 ? `Uploading your answer… ${Math.round(s.progress * 100)}%` : 'Converting your speech to text…'
    : s.status === 'saving' && !s.retrying ? 'Scoring and saving your answer…' : undefined;
  const timer = phase === 'recording' ? { left: recLeft, total: task.recordSec }
    : phase === 'audio-countdown' ? { left: audioLeft, total: task.audioDelaySec }
    : phase === 'audio-playing' ? { left: Math.max(0, audio.durationSec - audio.positionSec), total: audio.durationSec }
    : { left: prepLeft, total: prepSec };
  const nav = questionNav(page, loaded.total, busy);
  const reveal = task.reveal === 'content' ? { label: 'Transcript', text: question.text }
    : task.reveal === 'title' ? { label: 'Question', text: question.title }
    : task.reveal === 'audioText' && question.audioText ? { label: 'Transcript', text: question.audioText } : undefined;

  return <StackPage title={task.title} over="Speaking" onBack={guardedBack}
    onRefresh={idle && rec.status === 'idle' ? onRefresh : undefined} refreshing={refreshing}>

    <QuestionNav page={loaded.page} total={loaded.total}
      onPrev={nav.prev ? () => nav.prev && onPage(nav.prev) : undefined}
      onNext={nav.next ? () => nav.next && onPage(nav.next) : undefined} />

    <Banner tone="plain" icon="information-circle-outline" text={task.instruction(pteCore)} />
    {task.academicOnly && pteCore && <Banner tone="gold" icon="school-outline" text={`${task.title} is part of PTE Academic only. You can still practise it.`} />}

    <SpeakingPromptCard task={task} question={question} pteCore={pteCore} recording={rec.status === 'recording'} />

    {blocked && idle && <Banner tone="gold" icon="lock-closed-outline" text={blocked} />}

    {!blocked && audio.stage === 'error' && rec.status === 'idle' && idle && <Banner tone="red" icon="volume-mute-outline"
      text="The audio couldn’t load. Check your connection and try again." action={{ label: 'Retry', onPress: audio.reload }} />}

    {!blocked && rec.status === 'error' && <View style={{ gap: 10 }}>
      <Banner tone="red" icon="mic-off-outline" text={rec.message} />
      <ActionButton label={rec.permission ? 'Try again after allowing access' : 'Try again'} icon="refresh" onPress={restart} />
    </View>}

    {!blocked && phase && !scoringHint && !held && rec.status !== 'error' && <RecorderPanel phase={phase} listenStep={task.prompt === 'audio'}
      secondsLeft={timer.left} totalSeconds={timer.total} hint={phase === 'starting' && !task.tone ? 'Start speaking now.' : undefined}
      onStartNow={() => void beginRecording()} onStop={() => void recorder.stop()} />}

    {scoringHint && <RecorderPanel phase="finishing" listenStep={task.prompt === 'audio'} secondsLeft={0} totalSeconds={1} hint={scoringHint} onStartNow={restart} onStop={restart} />}
    {s.status === 'empty' && <Banner tone="gold" icon="ear-outline" text="We didn’t hear anything. Check your microphone and speak clearly when recording starts. No AI score was used." />}
    {s.status === 'blocked' && <Banner tone="gold" icon="lock-closed-outline" text={s.message} />}
    {s.status === 'failed' && <View style={{ gap: 10 }}>
      <Banner tone="red" icon="cloud-offline-outline" text={`${s.message} ${s.scoreMayBeUsed
        ? 'We couldn’t confirm whether an AI score was used; scoring again may use another one.' : 'No AI score was used.'}`} />
      <ActionButton label="Score again" icon="refresh" onPress={s.retry} />
    </View>}
    {s.status === 'unsaved' && <Banner tone="red" icon="cloud-offline-outline" text={`Your score wasn’t saved: ${s.message} Retry to keep it, or discard it to move on.`} />}
    {s.status === 'saving' && s.retrying && <Banner tone="plain" icon="cloud-upload-outline" text="Saving your score again…" />}
    {held && <SpeakingResult category={code} score={held.score} reference={question.text}
      transcript={held.answer.transcript} contentLabel={task.contentLabel(pteCore)} reveal={reveal}
      audioUri={held.answer.audioUri} playing={!!held.answer.audioUri && playback.playingUri === held.answer.audioUri}
      onPlay={held.answer.audioUri ? () => held.answer.audioUri && playback.toggle(held.answer.audioUri) : undefined}
      remaining={s.status === 'saved' ? s.remaining : undefined} />}

    {s.status === 'unsaved' && actions === 'retry-or-discard' && <View style={x.actions}>
      <ActionButton label="Discard result" icon="trash-outline" onPress={confirmDiscard} secondary />
      <ActionButton label="Retry save" icon="refresh" onPress={s.retry} />
    </View>}
    {actions === 'again-or-next' && <View style={x.actions}>
      <ActionButton label="Try again" icon="refresh" onPress={restart} secondary />
      {nav.next && <ActionButton label="Next question" icon="arrow-forward" onPress={() => nav.next && onPage(nav.next)} />}
    </View>}

    <AttemptList res={attempts} playingUri={playback.playingUri} onPlay={playback.toggle} />
  </StackPage>;
}

const useStyles = createStyles(() => ({
  actions: { flexDirection: 'row', gap: 10 },
}));
