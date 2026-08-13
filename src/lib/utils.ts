import type { Lesson } from '../data/lessons';

export const SPEEDS = [0.5, 0.75, 0.85, 1, 1.15, 1.25, 1.5, 1.75, 2] as const;

export function getAdjacentSpeed(current: number, direction: 1 | -1): number {
  const currentIndex = SPEEDS.findIndex((speed) => speed === current);
  const fallbackIndex = SPEEDS.findIndex((speed) => speed >= current);
  const baseIndex = currentIndex >= 0 ? currentIndex : Math.max(0, fallbackIndex);
  const nextIndex = Math.min(SPEEDS.length - 1, Math.max(0, baseIndex + direction));
  return SPEEDS[nextIndex] ?? 1;
}

export function formatTime(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const seconds = Math.floor(value % 60);
  const minutes = Math.floor(value / 60) % 60;
  const hours = Math.floor(value / 3600);
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function getProgressPercent(currentTime: number, duration: number): number {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((currentTime / duration) * 100)));
}

export function isComplete(currentTime: number, duration: number): boolean {
  return duration > 0 && currentTime / duration >= 0.95;
}

export function lessonStatus(
  progress: LessonProgress | undefined,
): 'new' | 'progress' | 'complete' {
  if (progress?.completed) return 'complete';
  if (progress && progress.currentTime > 5) return 'progress';
  return 'new';
}

export function filterLessons(
  items: Lesson[],
  query: string,
  filter: LessonFilter,
  progress: Record<string, LessonProgress>,
  favorites: string[],
): Lesson[] {
  const normalized = query.trim().toLocaleLowerCase('ar');
  return items.filter((lesson) => {
    const searchMatch =
      !normalized ||
      lesson.titleArabic.toLocaleLowerCase('ar').includes(normalized) ||
      String(lesson.number).includes(normalized) ||
      lesson.id.includes(normalized);
    if (!searchMatch) return false;
    if (filter === 'all') return true;
    if (filter === 'favorite') return favorites.includes(lesson.id);
    return lessonStatus(progress[lesson.id]) === filter;
  });
}

export function getAdjacentAvailableLesson(
  items: Lesson[],
  currentId: string,
  direction: 1 | -1,
): Lesson | undefined {
  const currentIndex = items.findIndex((lesson) => lesson.id === currentId);
  if (currentIndex < 0) return undefined;
  for (let index = currentIndex + direction; index >= 0 && index < items.length; index += direction) {
    if (items[index]?.isAvailable) return items[index];
  }
  return undefined;
}

export type LessonFilter = 'all' | 'new' | 'progress' | 'complete' | 'favorite';

export interface LessonProgress {
  currentTime: number;
  duration: number;
  percent: number;
  completed: boolean;
  updatedAt: string;
}
