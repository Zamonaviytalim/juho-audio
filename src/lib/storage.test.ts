import { describe, expect, it } from 'vitest';
import { defaultState, migrateState, saveState, loadState, STORAGE_VERSION } from './storage';

describe('versioned local storage', () => {
  it('falls back for invalid legacy data', () => {
    expect(migrateState(null)).toEqual(defaultState);
    expect(migrateState({ version: 0, playbackRate: -1 }).playbackRate).toBe(1);
  });

  it('migrates partial data without losing progress', () => {
    const migrated = migrateState({
      version: 0,
      progress: { 'lesson-01': { currentTime: 12 } },
      favorites: ['lesson-01'],
    });
    expect(migrated.version).toBe(STORAGE_VERSION);
    expect(migrated.favorites).toEqual(['lesson-01']);
    expect(migrated.progress['lesson-01']).toEqual({ currentTime: 12 });
  });

  it('uses dark mode by default and preserves an explicit new theme choice', () => {
    expect(defaultState.theme).toBe('dark');
    expect(migrateState({ version: 1, theme: 'light' }).theme).toBe('dark');
    expect(migrateState({ version: STORAGE_VERSION, theme: 'light' }).theme).toBe('light');
  });

  it('round-trips saved state', () => {
    const next = { ...defaultState, playbackRate: 1.25, lastLessonId: 'lesson-04' };
    saveState(next);
    expect(loadState()).toEqual(next);
  });
});
