import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { gapOf } from '../src/content/callIt';
import { THEMES } from '../src/content/themes';
import { buildTowerShare } from '../src/share/shareText';
import { BLOCK_H, buildTower, HAND, judge, MAX_W, MIN_W, scoreOf, WOBBLE_MAX } from '../src/content/trueTower';

describe('TRUE TOWER puzzle', () => {
  it('every theme builds an honest 7-card tower over 500 seeds', () => {
    for (const t of THEMES) {
      for (let s = 0; s < 500; s++) {
        const p = buildTower(new Rng(s * 7 + 1), t.id);
        expect(p.hand.length).toBe(HAND);
        expect(new Set(p.hand.map((i) => i.name)).size).toBe(HAND);
        // Truth is sorted, widths strictly shrink upward, ranks match
        p.truth.forEach((it, i) => {
          expect(it.rank).toBe(i);
          expect(it.width).toBeGreaterThanOrEqual(MIN_W - 1e-9);
          expect(it.width).toBeLessThanOrEqual(MAX_W + 1e-9);
          if (i > 0) {
            expect(it.width).toBeLessThan(p.truth[i - 1].width);
            // Neighbours are clearly apart, honest ranges respected
            expect(gapOf(p.cat, p.truth[i - 1].item, it.item), `${t.id} ${p.cat.id}`).toBeGreaterThanOrEqual(p.cat.scale === 'linear' ? 3 : 1.25);
          }
        });
        expect(p.rule.length).toBeGreaterThan(0);
      }
    }
  });

  it('the same seed and theme give the same tower', () => {
    for (const t of THEMES) {
      const a = buildTower(new Rng(9), t.id).hand.map((i) => i.name);
      const b = buildTower(new Rng(9), t.id).hand.map((i) => i.name);
      expect(a).toEqual(b);
    }
  });

  it('themed towers use the theme', () => {
    expect(buildTower(new Rng(3), 'gaming').cat.id).toBe('released');
    expect(['taller', 'built', 'stadiums']).toContain(buildTower(new Rng(3), 'skylines').cat.id);
    expect(['faster', 'heavier', 'lifespan']).toContain(buildTower(new Rng(3), 'wild').cat.id);
  });
});

describe('TRUE TOWER judging', () => {
  const W = [4.4, 3.9, 3.4, 2.9, 2.4, 1.9, 1.4];

  it('the true order is a clean TRUE TOWER', () => {
    const j = judge(W);
    expect(j.clean).toBe(true);
    expect(j.standing).toBe(7);
    expect(scoreOf(j, 7)).toEqual({ height: Math.round(7 * BLOCK_H * 2 * 10) / 10, trueTower: true });
    // Clean but stopped early: no double
    expect(scoreOf(judge(W.slice(0, 4)), 4).trueTower).toBe(false);
  });

  it('a close swap wobbles, a far swap tips and drops everything above', () => {
    const close = [4.4, 3.4, 3.9, 2.9];
    expect(judge(close).fits).toEqual(['fit', 'fit', 'wobble', 'fit']);
    const far = [4.4, 1.9, 3.9, 2.9];
    const j = judge(far);
    expect(j.fits).toEqual(['fit', 'fit', 'tip', 'fallen']);
    expect(j.tipAt).toBe(2);
    expect(j.standing).toBe(2);
  });

  it('reversed tips at block 2, and the wobble boundary is exact', () => {
    expect(judge(W.slice().reverse()).tipAt).toBe(2);
    // Mistakes compound: the narrowest block below is the real support
    expect(judge([4.4, 3.0, 3.4, 3.4]).fits).toEqual(['fit', 'fit', 'wobble', 'wobble']);
    expect(judge([4.4, 3.0, 3.4, 3.6]).fits).toEqual(['fit', 'fit', 'wobble', 'tip']);
    expect(judge([2, 2 + WOBBLE_MAX * 2]).fits[1]).toBe('wobble');
    expect(judge([2, 2 + WOBBLE_MAX * 2 + 0.01]).fits[1]).toBe('tip');
    expect(judge([2, 2]).fits[1]).toBe('fit');
  });
});

describe('TRUE TOWER share', () => {
  it('one row per stage, Summit on top, no names or values', () => {
    const s = buildTowerShare(14, 'The Wild', 31.4, [
      { fits: ['fit', 'fit', 'fit', 'fit'], sharp: 0 },
      { fits: ['fit', 'fit', 'wobble', 'fit', 'fit'], sharp: 1 },
      { fits: ['fit', 'fit', 'tip', 'fallen'], sharp: 0 },
      { fits: Array(7).fill('fit'), sharp: 4 },
    ], { trueTower: true, collapsed: false });
    const lines = s.split(String.fromCharCode(10));
    expect(lines[0]).toBe('Teeter #14 · The Wild · 31.4m');
    expect(lines[1]).toBe('🟩🟩🟩🟩🟩🟩🟩');
    expect(lines[3]).toBe('🟩🟩🟨🟩🟩');
    expect(lines[4]).toBe('🟩🟩🟩🟩');
    expect(lines[2]).toBe('🟩🟩🟥⬛');
    expect(lines[5]).toBe('⚡ 5 sharp · 🌟 TRUE TOWER');
    expect(s).not.toMatch(/whale|kg|\d{4}/i);
  });
});

import { buildClimb, isSharp, scoreStage, SHARP_H, STAGES } from '../src/content/trueTower';
import { CALL_CATEGORIES } from '../src/content/callIt';
import { poolsFor } from '../src/content/callIt';

describe('the daily climb', () => {
  it('4 stages, growing hands, distinct categories, summit on theme, honest gaps (500 seeds × themes)', () => {
    let tight = 0, total = 0;
    for (const t of THEMES) {
      const themeCats = new Set(poolsFor(t.id).map((p) => p.cat.id));
      for (let s = 0; s < 500; s++) {
        const c = buildClimb(new Rng(s * 13 + 5), t.id);
        expect(c.stages.map((st) => st.hand.length)).toEqual(STAGES.map((x) => x.cards));
        expect(new Set(c.stages.map((st) => st.cat.id)).size, `${t.id} ${s}`).toBe(4);
        expect(themeCats.has(c.stages[3].cat.id)).toBe(true);
        c.stages.forEach((st) => {
          expect(new Set(st.hand.map((i) => i.name)).size).toBe(st.hand.length);
          for (let i = 1; i < st.truth.length; i++) {
            const g = gapOf(st.cat, st.truth[i - 1].item, st.truth[i].item);
            expect(g).toBeGreaterThanOrEqual(st.spec[st.cat.scale][0]);
            if (st.spec.summit) { total++; if (g <= st.spec[st.cat.scale][1]) tight++; }
          }
        });
      }
    }
    // The Summit really is tight: most neighbour gaps sit inside the hard band
    expect(tight / total).toBeGreaterThan(0.8);
   }, 60000);

  it('same seed, same climb', () => {
    const a = buildClimb(new Rng(77), 'wild').stages.map((s) => s.hand.map((i) => i.name).join());
    const b = buildClimb(new Rng(77), 'wild').stages.map((s) => s.hand.map((i) => i.name).join());
    expect(a).toEqual(b);
  });

  it('SHARP: close calls only, both scales', () => {
    const heavy = CALL_CATEGORIES.find((c) => c.id === 'heavier')!;
    const first = CALL_CATEGORIES.find((c) => c.id === 'released')!;
    const it = (v: number) => ({ name: String(v), v, src: 'test' });
    expect(isSharp(heavy, it(140), it(100))).toBe(true);
    expect(isSharp(heavy, it(400), it(100))).toBe(false);
    expect(isSharp(first, it(1990), it(1993))).toBe(true);
    expect(isSharp(first, it(1990), it(1995))).toBe(false);
  });

  it('stage score: SHARP blocks are taller, fallen count 0, ×2 only for a full clean Summit', () => {
    let seed = 0;
    const hasSharp = (st: ReturnType<typeof buildClimb>['stages'][number]) => st.truth.some((t, i) => i > 0 && isSharp(st.cat, st.truth[i - 1].item, t.item));
    while (!hasSharp(buildClimb(new Rng(seed), 'wild').stages[3])) seed++;
    const summit = buildClimb(new Rng(seed), 'wild').stages[3];
    const right = summit.truth;
    const sc = scoreStage(summit.cat, right, judge(right.map((x) => x.width)), summit.spec);
    expect(sc.trueTower).toBe(true);
    const raw = sc.heights.reduce((a, b) => a + b, 0);
    expect(sc.height).toBeCloseTo(raw * 2, 1);
    expect(sc.heights.some((h) => h === SHARP_H)).toBe(true);
    // Stopped early: clean but no double
    const part = right.slice(0, 5);
    expect(scoreStage(summit.cat, part, judge(part.map((x) => x.width)), summit.spec).trueTower).toBe(false);
    // A tip zeroes the tipped block and everything above
    const bad = [right[0], right[6], right[1], right[2]];
    const sb = scoreStage(summit.cat, bad, judge(bad.map((x) => x.width)), summit.spec);
    expect(sb.heights.slice(2)).toEqual([0, 0]);
  });
});
