import { describe, expect, it } from 'vitest';
import { translations2 } from './translations2';
import { lessonWords2 } from './lessons2';

describe('2-qism tarjimalari', () => {
  it('48 ta dars uchun tarjima va ibrat bor', () => {
    for (let n = 1; n <= 48; n += 1) {
      const t = translations2[n];
      expect(t, `dars ${n}`).toBeDefined();
      expect(t.paras.length).toBeGreaterThanOrEqual(4);
      expect(t.paras.every((p) => p.trim().length > 20)).toBe(true);
      expect(t.ibra.length).toBeGreaterThan(10);
      expect(lessonWords2[n].length).toBeGreaterThanOrEqual(5);
    }
  });
});
