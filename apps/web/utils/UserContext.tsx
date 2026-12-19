import { tellSigningOut } from './signingOut';
import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import {
  AccountUser,
  clearStoredAuth,
  endSessionOnServer,
  fetchCurrentAccount,
  getStoredAuth,
  onSessionEvent,
  saveStoredAuth,
  signOutAllDevices,
} from './auth';
import { withoutRetiredAnswers } from './retiredAnswers';
import { getData, saveData, STORAGE_KEYS } from './storage';
import { fetchPlan, PlanResult, UserAnswers, PlanMetadata } from './planEngine';
import { ensureProgressionState, saveLocalProgressionState } from './progressionSync';
import {
  clearLocalSyncState,
  startAccountSync,
  stopAccountSync,
  syncAccountOnLogin,
  syncNow,
  unlockSyncForAdult,
} from './cloudSync';
import { triggerSync } from './offlineQueue';
import { ProgressionState } from './weeklyProgression';

// ============================================================
// Types
// ============================================================

export interface TeenConsent {
  given: boolean;
  guardian_name?: string;
  guardian_email?: string;
  consent_date?: string;
  sync_allowed: boolean;
}

// Extend UserAnswers to include teen_consent
export interface UserAnswersWithConsent extends UserAnswers {
  teen_consent?: TeenConsent;
}

export interface UserState {
  answers: UserAnswersWithConsent | null;
  plan: PlanResult | null;
  planMetadata: PlanMetadata | null;
  loading: boolean;
  error: string | null;
  teenConsent: TeenConsent | null;
  syncAllowed: boolean;
  userId: string | null;
  accessToken: string | null;
  accountUser: AccountUser | null;
  /** True when the server ended the sign-in, so the sign-in page can say why it's showing. */
  sessionEnded: boolean;
  regenerationError: string | null;
}

type Action =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_ANSWERS'; payload: UserAnswersWithConsent }
  | { type: 'SET_PLAN'; payload: { plan: PlanResult; metadata: PlanMetadata } }
  | { type: 'SET_TEEN_CONSENT'; payload: TeenConsent }
  | { type: 'SET_AUTH'; payload: { userId: string; accessToken: string; syncAllowed: boolean; accountUser?: AccountUser | null } }
  | { type: 'CLEAR_AUTH'; payload?: { sessionEnded: boolean } }
  | { type: 'CLEAR_USER' }
  | { type: 'HYDRATE'; payload: Partial<UserState> }
  | { type: 'SET_REGENERATION_ERROR'; payload: string | null };

// ============================================================
// Helpers
// ============================================================

// Increment when plan engine logic changes: every saved plan with an older version is rebuilt
// on the next app load. 1.2 (21 Nov 2026): the chosen level decides; new focus options.
const PLAN_VERSION = '1.3'; // 21 Nov 2026: up to 5 extra minutes, progression-built plans

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(',')}]`;
  }

  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const entries = Object.keys(record)
      .sort()
      .map(key => `${JSON.stringify(key)}:${stableSerialize(record[key])}`);
    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(value) ?? 'null';
}

function prepareProgression(answers: UserAnswersWithConsent, level?: unknown): void {
  const safeLevel = level === 'g' || level === 'm' || level === 'c' ? level : 'g';
  ensureProgressionState(answers, safeLevel).catch(() => {});
}

function hashAnswers(answers: UserAnswersWithConsent): string {
  const planAnswers = { ...answers };
  delete planAnswers.teen_consent;

  const serialized = stableSerialize(planAnswers);
  let hash = 0x811c9dc5;

  for (let i = 0; i < serialized.length; i++) {
    hash ^= serialized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }

  return (hash >>> 0).toString(16).padStart(8, '0');
}

function isPlanValid(metadata: PlanMetadata | null, answers: UserAnswersWithConsent): boolean {
  if (!metadata) return false;
  if (metadata.version !== PLAN_VERSION) return false;
  if (metadata.answersHash !== hashAnswers(answers)) return false;
  return true;
}

function createPlanMetadata(answers: UserAnswersWithConsent): PlanMetadata {
  return {
    version: PLAN_VERSION,
    answersHash: hashAnswers(answers),
    timestamp: Date.now(),
  };
}

// ============================================================
// Reducer
// ============================================================

const initialState: UserState = {
  answers: null,
  plan: null,
  planMetadata: null,
  loading: true,
  error: null,
  teenConsent: null,
  syncAllowed: true,
  userId: null,
  accessToken: null,
  accountUser: null,
  sessionEnded: false,
  regenerationError: null,
};

function userReducer(state: UserState, action: Action): UserState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'SET_ANSWERS': {
      const keepPlan = isPlanValid(state.planMetadata, action.payload);

      return {
        ...state,
        answers: action.payload,
        plan: keepPlan ? state.plan : null,
        planMetadata: keepPlan ? state.planMetadata : null,
        loading: false,
      };
    }
    case 'SET_PLAN':
      return { ...state, plan: action.payload.plan, planMetadata: action.payload.metadata, loading: false, regenerationError: null };
    case 'SET_TEEN_CONSENT':
      return { ...state, teenConsent: action.payload };
    case 'SET_AUTH':
      return {
        ...state,
        userId: action.payload.userId,
        accessToken: action.payload.accessToken,
        syncAllowed: action.payload.syncAllowed,
        accountUser: action.payload.accountUser !== undefined ? action.payload.accountUser : state.accountUser,
        sessionEnded: false,
      };
    case 'CLEAR_AUTH':
      return {
        ...initialState,
        sessionEnded: action.payload?.sessionEnded ?? false,
        loading: false,
      };
    case 'CLEAR_USER':
      return initialState;
    case 'HYDRATE':
      return { ...state, ...action.payload, loading: false };
    case 'SET_REGENERATION_ERROR':
      return { ...state, regenerationError: action.payload, loading: false };
    default:
      return state;
  }
}

// ============================================================
// Context
// ============================================================

interface UserContextType extends UserState {
  // Actions
  loadUserData: () => Promise<void>;
  saveAnswers: (answers: Partial<UserAnswersWithConsent>) => Promise<void>;
  regeneratePlan: (newAnswers?: Partial<UserAnswersWithConsent>, progression?: ProgressionState | null) => Promise<void>;
  registerUser: (answers: UserAnswersWithConsent, teenConsent?: TeenConsent) => Promise<void>;
  loginUser: (userId: string, accessToken: string, syncAllowed: boolean, user?: AccountUser | null, refreshToken?: string | null) => Promise<void>;
  updateAccountUser: (user: AccountUser) => Promise<void>;
  signOutAccount: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
  logoutUser: () => Promise<void>;
  clearError: () => void;
  clearRegenerationError: () => void;
}

const UserContext = createContext<UserContextType | null>(null);

// ============================================================
// Provider
// ============================================================

export function UserProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(userReducer, initialState);

  // The sign-in was renewed in the background, or the server ended it. When it ends, the app goes
  // quietly to the sign-in page; what's saved on the phone stays for the next sign-in.
  useEffect(
    () =>
      onSessionEvent((event) => {
        if (event.type === 'renewed') {
          const { userId, accessToken, syncAllowed, user } = event.session;
          dispatch({ type: 'SET_AUTH', payload: { userId, accessToken, syncAllowed, accountUser: user } });
          return;
        }
        stopAccountSync();
        clearStoredAuth().catch(() => {});
        dispatch({ type: 'CLEAR_AUTH', payload: { sessionEnded: true } });
      }),
    [],
  );

  // Hydrate from local storage on mount
  useEffect(() => {
    const hydrate = async () => {
      try {
        const [loadedAnswers, savedAuth] = await Promise.all([
          getData<UserAnswersWithConsent>(STORAGE_KEYS.USER_ANSWERS),
          getStoredAuth(),
        ]);
        let savedAnswers = loadedAnswers;
        if (savedAnswers) {
          // One-time cleanup of a retired answer. The plan doesn't depend on it (it only added a
          // note), so a plan that matched the old answers is kept: only its answers hash is renewed,
          // and nothing has to be rebuilt (which would need the server).
          const cleaned = withoutRetiredAnswers(savedAnswers);
          if (cleaned.changed) {
            const oldMetadata = await getData<PlanMetadata>(STORAGE_KEYS.PLAN_METADATA);
            const planMatched = !!oldMetadata && isPlanValid(oldMetadata, savedAnswers);
            savedAnswers = cleaned.answers;
            await saveData(STORAGE_KEYS.USER_ANSWERS, savedAnswers);
            if (planMatched) await saveData(STORAGE_KEYS.PLAN_METADATA, createPlanMetadata(savedAnswers));
          }
        }

        if (savedAnswers) {
          const teenConsent = (savedAnswers as UserAnswersWithConsent).teen_consent || null;
          
          // Check if cached plan is valid for current answers
          const savedPlanData = await getData<PlanResult>(STORAGE_KEYS.CURRENT_PLAN);
          const savedMetadata = await getData<PlanMetadata>(STORAGE_KEYS.PLAN_METADATA);
          
          const planIsValid = savedPlanData && savedMetadata && isPlanValid(savedMetadata, savedAnswers as UserAnswersWithConsent);
          
          dispatch({
            type: 'HYDRATE',
            payload: {
              answers: savedAnswers as UserAnswersWithConsent,
              plan: planIsValid ? savedPlanData : null,
              planMetadata: planIsValid ? savedMetadata : null,
              teenConsent,
              syncAllowed: (savedAnswers as UserAnswersWithConsent).teen_consent?.sync_allowed ?? true,
              ...(savedAuth?.accessToken
                ? {
                    userId: savedAuth.userId,
                    accessToken: savedAuth.accessToken,
                    syncAllowed: savedAuth.syncAllowed,
                    accountUser: savedAuth.user ?? null,
                  }
                : {}),
            },
          });
          if (planIsValid) prepareProgression(savedAnswers as UserAnswersWithConsent, (savedPlanData as any)?.level);

          // Regenerate plan if we have answers but no valid plan
          if (!planIsValid) {
            try {
              const generated = await fetchPlan(savedAnswers as UserAnswersWithConsent, null);
              const metadata = createPlanMetadata(savedAnswers as UserAnswersWithConsent);
              await Promise.all([
                saveData(STORAGE_KEYS.CURRENT_PLAN, generated),
                saveData(STORAGE_KEYS.PLAN_METADATA, metadata),
              ]);
              dispatch({ type: 'SET_PLAN', payload: { plan: generated, metadata } });
              prepareProgression(savedAnswers as UserAnswersWithConsent, generated.level);
            } catch (e) {
              console.error('Failed to fetch plan on hydrate:', e);
              dispatch({ type: 'SET_REGENERATION_ERROR', payload: e instanceof Error ? e.message : 'Failed to generate plan' });
            }
          }
        } else {
          dispatch({
            type: 'HYDRATE',
            payload: savedAuth?.accessToken
              ? {
                  userId: savedAuth.userId,
                  accessToken: savedAuth.accessToken,
                  syncAllowed: savedAuth.syncAllowed,
                  accountUser: savedAuth.user ?? null,
                }
              : {},
          });
        }
        if (savedAuth?.accessToken) {
          // A saved session: flush any dirty local changes to the account,
          // but do not pull, or an offline change could be overwritten. A teen
          // who did not allow syncing is also guarded inside cloudSync.
          if (savedAuth.syncAllowed) {
            startAccountSync(savedAuth.accessToken, savedAuth.userId).catch((e) => {
              console.error('Account sync failed:', e);
            });
          } else {
            stopAccountSync();
          }
          fetchCurrentAccount(savedAuth.accessToken)
            .then(async (freshUser) => {
              // Read again: the tokens may have just been renewed, or the person may have signed out.
              const current = await getStoredAuth();
              if (!current || current.userId !== freshUser.id) return;
              const resolvedSync = freshUser.sync_allowed ?? current.syncAllowed;
              if (!resolvedSync) stopAccountSync();
              await saveStoredAuth({ ...current, syncAllowed: resolvedSync, user: freshUser });
              dispatch({
                type: 'SET_AUTH',
                payload: {
                  userId: freshUser.id,
                  accessToken: current.accessToken,
                  syncAllowed: resolvedSync,
                  accountUser: freshUser,
                },
              });
              // A teen who turned 18: send up what was only on this phone until now.
              if (await unlockSyncForAdult(freshUser)) {
                if (await syncAccountOnLogin(current.accessToken, freshUser.id)) await loadUserData();
              }
            })
            .catch(() => {
              // No connection: stay signed in. A sign-in the server has ended arrives in onSessionEvent.
            });
        }
      } catch (e) {
        console.error('Failed to hydrate user state:', e);
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };
    hydrate();
  }, []);

  const loadUserData = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const [savedAnswers, savedPlan, savedMetadata, savedAuth] = await Promise.all([
        getData<UserAnswersWithConsent>(STORAGE_KEYS.USER_ANSWERS),
        getData<PlanResult>(STORAGE_KEYS.CURRENT_PLAN),
        getData<PlanMetadata>(STORAGE_KEYS.PLAN_METADATA),
        getStoredAuth(),
      ]);

      if (savedAnswers) {
        const teenConsent = (savedAnswers as UserAnswersWithConsent).teen_consent || null;
        const planIsValid = savedPlan && savedMetadata && isPlanValid(savedMetadata, savedAnswers);
        
        dispatch({
          type: 'HYDRATE',
          payload: {
            answers: savedAnswers,
            plan: planIsValid ? savedPlan : null,
            planMetadata: planIsValid ? savedMetadata : null,
            teenConsent,
            syncAllowed: (savedAnswers as UserAnswersWithConsent).teen_consent?.sync_allowed ?? true,
            ...(savedAuth?.accessToken
              ? {
                  userId: savedAuth.userId,
                  accessToken: savedAuth.accessToken,
                  syncAllowed: savedAuth.syncAllowed,
                  accountUser: savedAuth.user ?? null,
                }
              : {}),
          },
        });
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } catch (e) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load user data' });
    }
  };

  const saveAnswers = async (newAnswers: Partial<UserAnswersWithConsent>) => {
    if (!state.answers) return;

    const merged = { ...state.answers, ...newAnswers };
    try {
      await saveData(STORAGE_KEYS.USER_ANSWERS, merged);
    } catch (e) {
      console.error('Failed to save answers:', e);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to save answers' });
      return;
    }
    dispatch({ type: 'SET_ANSWERS', payload: merged });
  };

  const regeneratePlan = async (newAnswers?: Partial<UserAnswersWithConsent>, progression?: ProgressionState | null) => {
    const baseAnswers = state.answers;
    if (!baseAnswers) return;

    // Ensure we have a complete set of answers by merging with base
    // Use a helper to ensure all required fields are present
    const answersToUse = newAnswers
      ? ({ ...state.answers, ...newAnswers } as UserAnswersWithConsent)
      : state.answers!;

    // Persist and dispatch changed answers BEFORE calling fetchPlan
    // so that if generation fails, the old plan won't remain displayed
    await saveData(STORAGE_KEYS.USER_ANSWERS, answersToUse);
    dispatch({ type: 'SET_ANSWERS', payload: answersToUse });

    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_REGENERATION_ERROR', payload: null });
    try {
      const generated = await fetchPlan(answersToUse, state.accessToken, progression);
      const metadata = createPlanMetadata(answersToUse);
      await Promise.all([
        saveData(STORAGE_KEYS.CURRENT_PLAN, generated),
        saveData(STORAGE_KEYS.PLAN_METADATA, metadata),
      ]);
      dispatch({ type: 'SET_PLAN', payload: { plan: generated, metadata } });
      if (progression) {
        await saveLocalProgressionState(progression);
      } else {
        prepareProgression(answersToUse, generated.level);
      }
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : 'Failed to generate plan';
      dispatch({ type: 'SET_REGENERATION_ERROR', payload: errorMsg });
    }
  };

  const registerUser = async (answers: UserAnswersWithConsent, teenConsent?: TeenConsent) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      // Save answers locally first
      await saveData(STORAGE_KEYS.USER_ANSWERS, answers);
      dispatch({ type: 'SET_ANSWERS', payload: answers });

      if (teenConsent) {
        dispatch({ type: 'SET_TEEN_CONSENT', payload: teenConsent });
      }

      // Generate plan
      const generated = await fetchPlan(answers, null);
      const metadata = createPlanMetadata(answers);
      await Promise.all([
        saveData(STORAGE_KEYS.CURRENT_PLAN, generated),
        saveData(STORAGE_KEYS.PLAN_METADATA, metadata),
      ]);
      dispatch({ type: 'SET_PLAN', payload: { plan: generated, metadata } });
      prepareProgression(answers, generated.level);

      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (e) {
      dispatch({
        type: 'SET_ERROR',
        payload: e instanceof Error ? e.message : 'Failed to generate plan',
      });
      throw e;
    }
  };

  const loginUser = async (userId: string, accessToken: string, syncAllowed: boolean, user?: AccountUser | null, refreshToken?: string | null) => {
    const accountUser = user ?? null;
    await saveStoredAuth({ userId, accessToken, refreshToken: refreshToken ?? null, syncAllowed, user: accountUser });
    if (!syncAllowed) {
      stopAccountSync();
      dispatch({ type: 'SET_AUTH', payload: { userId, accessToken, syncAllowed, accountUser } });
      return;
    }
    // A real sign-in: upload this device's data to a brand-new account, or
    // restore the account's data on a new phone or after a reinstall. This
    // happens before the app opens (a short "Loading your account" in
    // between), so it opens on the right page: the questionnaire when the
    // account has no answers yet, Today when it has (owner, 11 Dec 2026:
    // "sign up or sign in first always", then the questionnaire).
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const pulledFromServer = await syncAccountOnLogin(accessToken, userId);
      if (pulledFromServer) await loadUserData();
    } catch (e) {
      console.error('Account sync failed:', e);
    }
    dispatch({ type: 'SET_AUTH', payload: { userId, accessToken, syncAllowed, accountUser } });
    dispatch({ type: 'SET_LOADING', payload: false });
  };

  const updateAccountUser = async (user: AccountUser) => {
    const current = await getStoredAuth();
    if (!current) return;
    await saveStoredAuth({ ...current, user });
    dispatch({
      type: 'SET_AUTH',
      payload: { userId: current.userId, accessToken: current.accessToken, syncAllowed: current.syncAllowed, accountUser: user },
    });
  };

  const signOutAccount = async () => {
    const current = await getStoredAuth();
    // What's still waiting goes up first, but a missing connection only holds things up for 4 seconds.
    await Promise.race([Promise.all([syncNow(), triggerSync()]).catch(() => {}), new Promise((done) => setTimeout(done, 4000))]);
    await clearLocalSyncState();
    await clearStoredAuth();
    dispatch({ type: 'CLEAR_AUTH' });
    // After leaving, so a slow or missing connection never holds up signing out.
    void tellSigningOut().then((pushToken) => endSessionOnServer(current?.refreshToken, pushToken));
  };

  const logoutUser = signOutAccount;

  // Throws when the server can't be reached: the other devices would still be signed in, so this one
  // stays signed in too and the screen says so.
  const signOutEverywhere = async () => {
    const current = await getStoredAuth();
    if (current) await signOutAllDevices(current.accessToken);
    await tellSigningOut();
    await clearLocalSyncState();
    await clearStoredAuth();
    dispatch({ type: 'CLEAR_AUTH' });
  };

  const clearError = () => {
    dispatch({ type: 'SET_ERROR', payload: null });
  };

  const clearRegenerationError = () => {
    dispatch({ type: 'SET_REGENERATION_ERROR', payload: null });
  };

  const value: UserContextType = {
    ...state,
    loadUserData,
    saveAnswers,
    regeneratePlan,
    registerUser,
    loginUser,
    updateAccountUser,
    signOutAccount,
    signOutEverywhere,
    logoutUser,
    clearError,
    clearRegenerationError,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

// ============================================================
// Hook
// ============================================================

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
