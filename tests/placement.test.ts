import { describe, expect, it } from 'vitest';
import { classifyDrop, MAX_GOOD_DAMAGE, MISS_DAMAGE, PERFECT_TOL, swingFor } from '../src/tower/placement';

describe('DROP IT placement', () => {
  it('dead center and near center are perfect', () => {
    expect(classifyDrop(0, 3.2).kind).toBe('perfect');
    expect(classifyDrop(PERFECT_TOL, 3.2).kind).toBe('perfect');
    expect(classifyDrop(-PERFECT_TOL, 2).kind).toBe('perfect');
    expect(classifyDrop(0.1, 2).heal).toBeGreaterThan(0);
  });

  it('over the tower but off-center is good, past the edge is a miss', () => {
    expect(classifyDrop(0.5, 3.2).kind).toBe('good');
    expect(classifyDrop(1.6, 3.2).kind).toBe('good');
    expect(classifyDrop(1.61, 3.2).kind).toBe('miss');
    expect(classifyDrop(-1.01, 2).kind).toBe('miss');
    expect(classifyDrop(-1.01, 2).damage).toBe(MISS_DAMAGE);
  });

  it('damage never shrinks as the offset grows, and stays capped', () => {
    let prev = 0;
    for (let o = 0; o <= 1.6; o += 0.01) {
      const r = classifyDrop(o, 3.2);
      if (r.kind === 'miss') break;
      expect(r.damage).toBeGreaterThanOrEqual(prev);
      expect(r.damage).toBeLessThanOrEqual(MAX_GOOD_DAMAGE);
      prev = r.damage;
    }
    expect(prev).toBe(MAX_GOOD_DAMAGE);
  });

  it('the first floor can never miss on the wide base; later floors swing wider and faster', () => {
    expect(swingFor(0, 0, false).amp).toBeLessThan(4.6 / 2);
    expect(swingFor(5, 0, false).amp).toBeGreaterThan(swingFor(0, 0, false).amp);
    expect(swingFor(5, 0, false).period).toBeLessThan(swingFor(0, 0, false).period);
    expect(swingFor(3, 3, false).period).toBeLessThan(swingFor(3, 0, false).period);
    expect(swingFor(6, 3, true).period).toBeGreaterThanOrEqual(1.35);
  });
});
