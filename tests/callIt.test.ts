import { describe, expect, it } from 'vitest';
import { CALL_CATEGORIES, rangeOf, shownValue } from '../src/content/callIt';

describe('CALL IT content', () => {
  it('every category has enough items, no duplicate names, sane values', () => {
    for (const c of CALL_CATEGORIES) {
      expect(c.items.length, c.id).toBeGreaterThanOrEqual(20);
      expect(new Set(c.items.map((i) => i.name)).size, c.id).toBe(c.items.length);
      for (const it of c.items) {
        const [lo, hi] = rangeOf(c, it);
        expect(lo, it.name).toBeLessThanOrEqual(it.v);
        expect(hi, it.name).toBeGreaterThanOrEqual(it.v);
        if (c.scale === 'ratio') expect(it.v, it.name).toBeGreaterThan(0);
        if (c.id === 'released') expect(it.v).toBeLessThanOrEqual(2026);
        expect(shownValue(c, it).length).toBeGreaterThan(0);
      }
    }
  });
});
