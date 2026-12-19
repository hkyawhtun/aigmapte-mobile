import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setUnauthorizedHandler } from '../../api/http';
import { isRecord } from '../../api/guards';
import { authApi, User } from './api/auth.api';
import { clearSession, endSession, restoreSession, startSession } from './session';

export type ExamType = 'academic' | 'core';
export type ExamProfile = { exam: ExamType; target: number; examWhen: number };
/** `ExamProfile.examWhen` is an index into these labels. */
export const EXAM_WHEN_LABELS = ['In 2 weeks', 'In about a month', 'In 2–3 months', 'Not booked yet'] as const;

export type SessionStatus = 'restoring' | 'signedOut' | 'signedIn';

type AuthState = {
  ready: boolean;
  status: SessionStatus;
  /** Null while signed in only if the session was restored offline. */
  user: User | null;
  onboarded: boolean;
  profile: ExamProfile | null;
  /** One-off message for the sign-in screen (e.g. session expired). */
  notice?: string;
  completeOnboarding: () => void;
  /** Validates `token` with the server and starts the session. Throws `AuthError`. */
  signIn: (token: string, options?: { remember?: boolean }) => Promise<void>;
  completeSetup: (profile: ExamProfile) => void;
  signOut: () => Promise<void>;
};

/**
 * Non-sensitive device preferences only (AsyncStorage). The access token is in SecureStore
 * (see `session.ts`); user details come from the server and are never persisted.
 * Exam profiles are keyed by user id so one student's setup never leaks to another.
 */
type Prefs = { onboarded: boolean; profiles: Record<string, ExamProfile>; lastUserId?: string };
const PREFS_KEY = 'aigma.prefs.v2';
/** Demo-era blob that held a fake session in AsyncStorage; migrated (onboarded flag only) and deleted. */
const LEGACY_KEY = 'aigma.auth.v1';
const EMPTY: Prefs = { onboarded: false, profiles: {} };
const EXPIRED = 'Your session has expired. Please sign in again.';

function toProfile(v: unknown): ExamProfile | null {
  if (!isRecord(v)) return null;
  const { exam, target, examWhen } = v;
  if ((exam !== 'academic' && exam !== 'core') || typeof target !== 'number' || typeof examWhen !== 'number') return null;
  return { exam, target, examWhen };
}

function toPrefs(v: unknown): Prefs {
  if (!isRecord(v)) return EMPTY;
  const profiles: Record<string, ExamProfile> = {};
  if (isRecord(v.profiles)) {
    for (const [id, p] of Object.entries(v.profiles)) { const profile = toProfile(p); if (profile) profiles[id] = profile; }
  }
  return { onboarded: v.onboarded === true, profiles, lastUserId: typeof v.lastUserId === 'string' ? v.lastUserId : undefined };
}

async function loadPrefs(): Promise<Prefs> {
  const raw = await AsyncStorage.getItem(PREFS_KEY);
  if (raw) return toPrefs(JSON.parse(raw));
  const legacy = await AsyncStorage.getItem(LEGACY_KEY);
  if (!legacy) return EMPTY;
  let onboarded = false;
  try { const old: unknown = JSON.parse(legacy); onboarded = isRecord(old) && old.onboarded === true; } catch { /* corrupt */ }
  const prefs: Prefs = { ...EMPTY, onboarded };
  await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  await AsyncStorage.removeItem(LEGACY_KEY);
  return prefs;
}

type Session = { status: SessionStatus; user: User | null };
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(EMPTY);
  const [session, setSession] = useState<Session>({ status: 'restoring', user: null });
  const [notice, setNotice] = useState<string>();
  /** Single-flight guard: parallel 401s, or a 401 from our own logout call, end the session once. */
  const ending = useRef(false);

  const updatePrefs = useCallback((fn: (p: Prefs) => Prefs) => {
    setPrefs(prev => {
      const next = fn(prev);
      AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const signedInAs = useCallback((user: User) => {
    setSession({ status: 'signedIn', user });
    updatePrefs(p => ({ ...p, onboarded: true, lastUserId: user.id }));
  }, [updatePrefs]);

  // App launch: load preferences and restore + validate the stored session.
  useEffect(() => {
    let alive = true;
    Promise.all([loadPrefs().catch(() => EMPTY), restoreSession().catch(() => ({ status: 'signedOut' as const }))])
      .then(([loaded, restored]) => {
        if (!alive) return;
        setPrefs(loaded);
        if (restored.status === 'signedIn' && restored.user) signedInAs(restored.user);
        else setSession({ status: restored.status, user: null });
      });
    return () => { alive = false; };
  }, [signedInAs]);

  // Any authenticated request that returns 401 ends the session.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (ending.current) return;
      ending.current = true;
      void clearSession().finally(() => {
        setSession({ status: 'signedOut', user: null });
        setNotice(EXPIRED);
        ending.current = false;
      });
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Session restored offline: fetch the user once the app comes back to the foreground.
  useEffect(() => {
    if (session.status !== 'signedIn' || session.user) return;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') authApi.getUser().then(signedInAs).catch(() => { /* still offline; a 401 is handled globally */ });
    });
    return () => sub.remove();
  }, [session, signedInAs]);

  const signIn = useCallback(async (token: string, options?: { remember?: boolean }) => {
    const user = await startSession(token, options?.remember ?? true);
    setNotice(undefined);
    signedInAs(user);
  }, [signedInAs]);

  const signOut = useCallback(async () => {
    if (ending.current) return;
    ending.current = true;
    try {
      await endSession();
    } finally {
      setSession({ status: 'signedOut', user: null });
      updatePrefs(p => ({ ...p, lastUserId: undefined }));
      ending.current = false;
    }
  }, [updatePrefs]);

  const profileKey = session.user?.id ?? prefs.lastUserId;
  const value = useMemo<AuthState>(() => ({
    ready: session.status !== 'restoring',
    status: session.status,
    user: session.user,
    onboarded: prefs.onboarded,
    profile: (profileKey && prefs.profiles[profileKey]) || null,
    notice,
    completeOnboarding: () => updatePrefs(p => ({ ...p, onboarded: true })),
    signIn,
    completeSetup: profile => { if (profileKey) updatePrefs(p => ({ ...p, profiles: { ...p.profiles, [profileKey]: profile } })); },
    signOut,
  }), [session, prefs, profileKey, notice, updatePrefs, signIn, signOut]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export const isValidEmail = (v: string): boolean => /^\S+@\S+\.\S+$/.test(v);

/** 0–4: length ≥ 8, uppercase, digit, symbol. */
export const passwordScore = (v: string): number =>
  Number(v.length >= 8) + Number(/[A-Z]/.test(v)) + Number(/\d/.test(v)) + Number(/[^A-Za-z0-9]/.test(v));
