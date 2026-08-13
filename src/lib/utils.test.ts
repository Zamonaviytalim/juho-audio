import { describe, expect, it } from 'vitest';
import { lessons } from '../data/lessons';
import {
  filterLessons,
  formatTime,
  getAdjacentAvailableLesson,
  getAdjacentSpeed,
  getProgressPercent,
  isComplete,
  SPEEDS,
  type LessonProgress,
} from './utils';

const progress: LessonProgress = {
  currentTime: 50,
  duration: 100,
  percent: 50,
  completed: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('player utilities', () => {
  it('formats durations safely', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65)).toBe('1:05');
    expect(formatTime(3661)).toBe('1:01:01');
    expect(formatTime(Number.NaN)).toBe('0:00');
  });

  it('calculates progress and 95% completion', () => {
    expect(getProgressPercent(45, 100)).toBe(45);
    expect(getProgressPercent(200, 100)).toBe(100);
    expect(isComplete(94.9, 100)).toBe(false);
    expect(isComplete(95, 100)).toBe(true);
  });

  it('contains every required playback speed', () => {
    expect(SPEEDS).toEqual([0.5, 0.75, 0.85, 1, 1.15, 1.25, 1.5, 1.75, 2]);
  });

  it('steps playback speed up and down within the supported range', () => {
    expect(getAdjacentSpeed(1, -1)).toBe(0.85);
    expect(getAdjacentSpeed(1, 1)).toBe(1.15);
    expect(getAdjacentSpeed(0.5, -1)).toBe(0.5);
    expect(getAdjacentSpeed(2, 1)).toBe(2);
  });

  it('searches by Arabic title and lesson number', () => {
    expect(filterLessons(lessons, 'الْمِفْتَاحُ', 'all', {}, [])).toHaveLength(1);
    expect(filterLessons(lessons, '30', 'all', {}, [])[0]?.id).toBe('lesson-30');
  });

  it('filters progress and favourites', () => {
    expect(filterLessons(lessons, '', 'progress', { 'lesson-01': progress }, []).map((lesson) => lesson.id)).toEqual(['lesson-01']);
    expect(filterLessons(lessons, '', 'favorite', {}, ['lesson-03']).map((lesson) => lesson.id)).toEqual(['lesson-03']);
  });

  it('skips unavailable lessons for adjacent navigation', () => {
    const items = lessons.slice(0, 3).map((lesson, index) => ({ ...lesson, isAvailable: index !== 1 }));
    expect(getAdjacentAvailableLesson(items, 'lesson-01', 1)?.id).toBe('lesson-03');
    expect(getAdjacentAvailableLesson(items, 'lesson-03', -1)?.id).toBe('lesson-01');
  });
});
