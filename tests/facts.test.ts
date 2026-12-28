import { describe, expect, it } from 'vitest';
import { gapOf, poolsFor, rangeOf, shownValue } from '../src/content/callIt';
import { CATEGORIES } from '../src/content/data';
import { sourceUrl } from '../src/content/facts';
import { THEMES, themeFor } from '../src/content/themes';
import { buildDailyClimb, SHORT_COOLDOWN } from '../src/content/trueTower';

describe('fact database', () => {
  it('every category is complete and every item is sourced and sane', () => {
    const ids = new Set<string>();
    for (const c of CATEGORIES) {
      expect(ids.has(c.id), c.id).toBe(false);
      ids.add(c.id);
      expect(c.rule.length && c.short.length && c.question.length, c.id).toBeTruthy();
      expect(c.items.length, c.id).toBeGreaterThanOrEqual(40);
      expect(new Set(c.items.map((i) => i.name)).size, `${c.id}: duplicate names`).toBe(c.items.length);
      for (const it of c.items) {
        const where = `${c.id}: ${it.name}`;
        expect(Number.isFinite(it.v), where).toBe(true);
        expect(sourceUrl(it), where).toMatch(/^https:\/\/\S+$/);
        const [lo, hi] = rangeOf(c, it);
        expect(lo, where).toBeLessThanOrEqual(it.v);
        expect(hi, where).toBeGreaterThanOrEqual(it.v);
        if (c.scale === 'ratio') expect(it.v, where).toBeGreaterThan(0);
        if (c.family === 'year') {
          expect(Number.isInteger(it.v), where).toBe(true);
          expect(it.v, where).toBeLessThanOrEqual(2026);
        }
        expect(shownValue(c, it), where).not.toMatch(/NaN|undefined|Infinity/);
        expect(it.name.trim(), where).toBe(it.name);
      }
    }
  });

  it('every theme pool exists and is big enough for a Summit', () => {
    for (const t of THEMES) {
      if (!t.pools) continue;
      for (const p of t.pools) expect(CATEGORIES.some((c) => c.id === p.cat), `${t.id}: ${p.cat}`).toBe(true);
      const size = poolsFor(t.id).reduce((n, p) => n + p.cat.items.length, 0);
      expect(size, t.id).toBeGreaterThanOrEqual(60);
    }
  });
});

describe('daily climbs', () => {
  const DAYS = 150;
  const climbs = Array.from({ length: DAYS }, (_, i) => buildDailyClimb(i + 1));

  it('are fair: honest gaps, no repeated names, varied families, Summit on theme', () => {
    climbs.forEach((c, i) => {
      const day = i + 1;
      expect(c.stages.length).toBe(4);
      const names = c.stages.flatMap((s) => s.truth.map((t) => t.name));
      expect(new Set(names).size, `day ${day}`).toBe(names.length);
      expect(new Set(c.stages.map((s) => s.cat.id)).size, `day ${day}`).toBe(4);
      const fams = c.stages.map((s) => s.cat.family);
      expect(fams.filter((f) => f === 'year').length, `day ${day}`).toBeLessThanOrEqual(2);
      const other = fams.filter((f) => f !== 'year');
      expect(new Set(other).size, `day ${day}`).toBe(other.length);
      for (const s of c.stages) {
        expect(s.truth.length).toBe(s.spec.cards);
        const lo = s.spec[s.cat.scale][0];
        for (let k = 1; k < s.truth.length; k++) {
          expect(gapOf(s.cat, s.truth[k - 1].item, s.truth[k].item), `day ${day} ${s.cat.id}`).toBeGreaterThanOrEqual(lo);
        }
      }
      const summit = c.stages[3];
      const pools = themeFor(day).pools;
      if (pools) expect(pools.map((p) => p.cat), `day ${day}`).toContain(summit.cat.id);
    });
  });

  it('rarely repeat an item soon', () => {
    const last = new Map<string, number>();
    let soon = 0, total = 0;
    climbs.forEach((c, i) => {
      for (const s of c.stages) for (const t of s.truth) {
        const p = last.get(t.name);
        if (p !== undefined && i - p < SHORT_COOLDOWN) soon++;
        total++;
        last.set(t.name, i);
      }
    });
    expect(soon / total).toBeLessThan(0.01);
  });

  it('are deterministic', () => {
    expect(buildDailyClimb(37)).toBe(climbs[36]);
  });
});

describe('history snapshot', () => {
  it('a saved window reproduces the exact same days as generating from launch', async () => {
    const { vi } = await import('vitest');
    vi.resetModules();
    const a = await import('../src/content/trueTower');
    const names = (c: { stages: { truth: { name: string }[] }[] }) => c.stages.map((s) => s.truth.map((t) => t.name).join('/'));
    const full = names(a.buildDailyClimb(120));
    const snap = JSON.parse(JSON.stringify(a.historySnapshot(119)));
    vi.resetModules();
    const b = await import('../src/content/trueTower');
    expect(b.seedHistory(snap)).toBe(true);
    const t0 = performance.now();
    expect(names(b.buildDailyClimb(120))).toEqual(full);
    expect(performance.now() - t0).toBeLessThan(200);
    expect(b.seedHistory({ ...snap, hash: 'old' })).toBe(false);
  });
});
