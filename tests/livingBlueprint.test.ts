import { describe, expect, it } from 'vitest';
import type { DayRecord } from '../src/core/storage';
import { buildingOf, buildingTop, floorsTop, type Floor } from '../src/render/city';
import { anticipate, easeInOut, easeOut, overshoot, spring, squashPulse, stagger } from '../src/render/motion';
import { boil, h1, setBoil, strokePoints } from '../src/render/sketch';
import { sketchBorder } from '../src/ui/sketchBorder';

const rec = (o: Partial<DayRecord>): DayRecord => ({ day: 12, height: 18.4, outcome: 'topout', share: '', ...o }) as DayRecord;

describe('sketch: hand-drawn ink is deterministic', () => {
  it('hash stays in [0, 1) and repeats per input', () => {
    for (let n = -500; n < 500; n += 7) {
      const v = h1(n);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      expect(h1(n)).toBe(v);
    }
  });

  it('the same seed draws the same stroke, a new seed a different one', () => {
    const a = strokePoints(0, 0, 200, 0, 5, { over: 6 });
    expect(strokePoints(0, 0, 200, 0, 5, { over: 6 })).toEqual(a);
    expect(strokePoints(0, 0, 200, 0, 6, { over: 6 })).not.toEqual(a);
  });

  it('strokes start and end at their points when there is no overshoot', () => {
    const p = strokePoints(10, 20, 110, 80, 3, { over: 0 });
    expect(p[0].x).toBeCloseTo(10, 6);
    expect(p[0].y).toBeCloseTo(20, 6);
    expect(p.at(-1)!.x).toBeCloseTo(110, 6);
    expect(p.at(-1)!.y).toBeCloseTo(80, 6);
  });

  it('boil cycles three drawings, and holds still for reduced motion', () => {
    const seen = new Set<number>();
    for (let t = 0; t < 2; t += 1 / 60) seen.add(boil(t, 1));
    expect(seen.size).toBe(3);
    setBoil(false);
    expect(boil(0.4, 1)).toBe(boil(1.3, 1));
    setBoil(true);
  });

  it('DOM borders are stable per seed', () => {
    expect(sketchBorder(3, '#fff')).toBe(sketchBorder(3, '#fff'));
    expect(sketchBorder(3, '#fff')).not.toBe(sketchBorder(4, '#fff'));
    expect(sketchBorder(3, '#fff')).toMatch(/^url\("data:image\/svg\+xml,/);
  });
});

describe('motion: cartoon easing lands where it should', () => {
  it('every ease starts at 0 and ends at 1, clamped outside', () => {
    for (const f of [easeOut, easeInOut, anticipate, overshoot]) {
      expect(f(0)).toBeCloseTo(0, 6);
      expect(f(1)).toBeCloseTo(1, 6);
      expect(f(-3)).toBeCloseTo(0, 6);
      expect(f(4)).toBeCloseTo(1, 6);
    }
  });

  it('anticipation dips below zero first, overshoot rises past one', () => {
    expect(Math.min(...[0.05, 0.1, 0.15, 0.2].map((k) => anticipate(k)))).toBeLessThan(0);
    expect(Math.max(...[0.6, 0.7, 0.8, 0.9].map((k) => overshoot(k)))).toBeGreaterThan(1);
  });

  it('springs settle, squash fades out', () => {
    expect(spring(0)).toBeCloseTo(0, 6);
    expect(spring(3)).toBeCloseTo(1, 3);
    expect(squashPulse(-0.1)).toBe(0);
    expect(squashPulse(1)).toBe(0);
  });

  it('a stagger plays every item through, first to last', () => {
    for (let i = 0; i < 5; i++) {
      expect(stagger(0, i, 5)).toBe(0);
      expect(stagger(1, i, 5)).toBe(1);
    }
    expect(stagger(0.3, 0, 5)).toBeGreaterThan(stagger(0.3, 4, 5));
  });
});

describe('city: your towers, honestly', () => {
  it('an old record without a build still makes a building as tall as its score', () => {
    const b = buildingOf(rec({ height: 18.4 }));
    expect(b.floors[0][3]).toBe(3); // the lobby
    const blocks = b.floors.filter((f) => f[3] === 0).reduce((a, f) => a + f[1], 0);
    expect(blocks).toBeCloseTo(18.4, 6);
    expect(b.theme).toBe('mixed');
    expect(buildingOf(rec({ height: 18.4 }))).toEqual(b);
  });

  it('a saved build is drawn floor for floor', () => {
    const f: Floor[] = [[4.6, 0.9, 0, 3], [3.8, 1, 0.1, 0], [3.1, 1.4, -0.1, 1], [4.2, 0.55, 0, 2], [2.4, 1, 0, 0]];
    const b = buildingOf(rec({ build: { th: 'space', f }, trueTower: true }));
    expect(b.floors).toEqual(f);
    expect(b.theme).toBe('space');
    expect(b.gold).toBe(true);
    expect(floorsTop(b)).toBeCloseTo(4.85, 6);
    expect(buildingTop(b)).toBeGreaterThan(floorsTop(b));
  });

  it('a TRUE TOWER bonus stands as a spire, so blocks + spire = the score', () => {
    const f: Floor[] = [[4.6, 0.9, 0, 3], [3.8, 1, 0, 0], [4.2, 0.55, 0, 2], [3.1, 1.4, 0, 1]];
    const b = buildingOf(rec({ height: 4.8, trueTower: true, build: { th: 'space', f } }));
    expect(b.spire).toBeCloseTo(4.8 - 2.4, 6);
    expect(buildingOf(rec({ height: 2.4, build: { th: 'space', f } })).spire).toBe(0);
  });

  it('a collapse before any girder is an empty lot', () => {
    const b = buildingOf(rec({ height: 0, outcome: 'collapse', build: { th: 'wild', f: [[4.6, 0.9, 0, 3]] } }));
    expect(b.floors.length).toBe(1);
    expect(b.outcome).toBe('collapse');
    expect(buildingTop(b)).toBeCloseTo(0.9 + 1.6, 6);
  });
});
