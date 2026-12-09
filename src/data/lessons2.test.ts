import { describe, expect, it } from 'vitest';
import { lessonTitles2, lessonWords2 } from './lessons2';

describe('2-qism katalogi', () => {
  it('48 ta sarlavha va har biriga so‘z boyligi mavjud', () => {
    expect(lessonTitles2).toHaveLength(48);
    for (let number = 1; number <= 48; number += 1) {
      expect(lessonWords2[number]?.length).toBeGreaterThanOrEqual(5);
      for (const [arabic, uzbek] of lessonWords2[number]) {
        expect(arabic.length).toBeGreaterThan(0);
        expect(uzbek.length).toBeGreaterThan(0);
      }
    }
  });
});
