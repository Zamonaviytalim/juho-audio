import type { LessonProgress } from './utils';

import { bookInfo } from '../data/book';
const STORAGE_KEY = bookInfo.storageKey;
export const STORAGE_VERSION = 2;

export interface PersistedState {
  version: number;
  progress: Record<string, LessonProgress>;
  lastLessonId: string | null;
  playbackRate: number;
  autoplay: boolean;
  favorites: string[];
  theme: 'light' | 'dark';
  sleepTimerMinutes: number | 'lesson-end' | null;
}

export const defaultState: PersistedState = {
  version: STORAGE_VERSION,
  progress: {},
  lastLessonId: null,
  playbackRate: 1,
  autoplay: false,
  favorites: [],
  theme: 'dark',
  sleepTimerMinutes: null,
};

export function migrateState(value: unknown): PersistedState {
  if (!value || typeof value !== 'object') return { ...defaultState };
  const candidate = value as Partial<PersistedState>;
  const progress = candidate.progress && typeof candidate.progress === 'object' ? candidate.progress : {};
  const savedTheme =
    typeof candidate.version === 'number' &&
    candidate.version >= 2 &&
    (candidate.theme === 'light' || candidate.theme === 'dark')
      ? candidate.theme
      : defaultState.theme;
  return {
    ...defaultState,
    ...candidate,
    version: STORAGE_VERSION,
    progress,
    favorites: Array.isArray(candidate.favorites) ? candidate.favorites : [],
    theme: savedTheme,
    playbackRate:
      typeof candidate.playbackRate === 'number' && candidate.playbackRate > 0
        ? candidate.playbackRate
        : 1,
  };
}

export function loadState(): PersistedState {
  if (typeof window === 'undefined') return { ...defaultState };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? migrateState(JSON.parse(raw)) : { ...defaultState };
  } catch {
    return { ...defaultState };
  }
}

export function saveState(state: PersistedState): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: STORAGE_VERSION }));
}

export function clearStoredProgress(state: PersistedState): PersistedState {
  const next = { ...state, progress: {}, lastLessonId: null };
  saveState(next);
  return next;
}
