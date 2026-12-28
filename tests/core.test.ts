import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { dayNumber } from '../src/core/daily';

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = new Rng('x'), b = new Rng('x');
    for (let i = 0; i < 50; i++) expect(a.next()).toBe(b.next());
  });
  it('int stays in range', () => {
    const r = new Rng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(2, 5);
      expect(v).toBeGreaterThanOrEqual(2);
      expect(v).toBeLessThanOrEqual(5);
    }
  });
});

describe('daily', () => {
  it('launch day is #1 and counts local days', () => {
    expect(dayNumber(new Date(2026, 11, 11, 9))).toBe(1);
    expect(dayNumber(new Date(2026, 11, 11, 23, 59))).toBe(1);
    expect(dayNumber(new Date(2026, 11, 12, 0, 1))).toBe(2);
    expect(dayNumber(new Date(2027, 2, 30, 12))).toBe(110); // across a DST change
  });
});
