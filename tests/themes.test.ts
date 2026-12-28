import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { poolsFor } from '../src/content/callIt';
import { THEMES, themeFor } from '../src/content/themes';
import { buildClimb } from '../src/content/trueTower';

describe('daily themes', () => {
  it('themeFor is deterministic, uses every theme, and never repeats on consecutive days', () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 60; d++) {
      expect(themeFor(d).id).toBe(themeFor(d).id);
      expect(themeFor(d).id).not.toBe(themeFor(d + 1).id);
      seen.add(themeFor(d).id);
    }
    expect(seen.size).toBe(THEMES.length);
  });

  it('every themed pool has enough items to fill a run', () => {
    for (const t of THEMES) {
      for (const p of poolsFor(t.id)) expect(p.cat.items.length, `${t.id} ${p.key}`).toBeGreaterThanOrEqual(11);
    }
  });

  it('every theme builds on-theme Summits over 200 seeds', () => {
    for (const t of THEMES) {
      const allowed = new Set(poolsFor(t.id).flatMap((p) => p.cat.items.map((i) => `${p.cat.id}|${i.name}`)));
      for (let s = 0; s < 200; s++) {
        const summit = buildClimb(new Rng(s * 31), t.id).stages[3];
        for (const it of summit.truth) expect(allowed.has(`${summit.cat.id}|${it.name}`), `${t.id} ${it.name}`).toBe(true);
      }
    }
  }, 60_000);
});
