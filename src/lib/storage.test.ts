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

  it('round-trips saved state', () => {
    const next = { ...defaultState, playbackRate: 1.25, lastLessonId: 'lesson-04' };
    saveState(next);
    expect(loadState()).toEqual(next);
  });
});

