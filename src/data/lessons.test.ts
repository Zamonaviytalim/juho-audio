import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { lessons, lessonTitles } from './lessons';

describe('lesson catalogue', () => {
  it('keeps exactly 30 ordered lessons and stable ids', () => {
    expect(lessons).toHaveLength(30);
    expect(lessons.map((lesson) => lesson.id)).toEqual(
      Array.from({ length: 30 }, (_, index) => `lesson-${String(index + 1).padStart(2, '0')}`),
    );
  });

  it('preserves the supplied Arabic text byte-for-byte', () => {
    const fingerprint = createHash('sha256').update(lessonTitles.join('\n')).digest('hex');
    expect(fingerprint).toBe('94fdf6fff554675fb4256f009c47fcd36ce137931f2ec05299d7ab7f1c0fbdc5');
  });

  it('uses configurable GitHub Pages-safe relative audio paths', () => {
    for (const lesson of lessons) {
      expect(lesson.audioSrc).toMatch(/^audio\/lesson-\d{2}\.(mp3|m4a|aac|ogg|wav|webm)$/);
      expect(lesson.audioSrc.startsWith('/')).toBe(false);
    }
  });
});
