import { THEMES, type ThemeId, type ThemePool } from './themes';

/**
 * CALL IT content: two things, one question ("Which came out first?").
 *
 * Honesty rules:
 *  - Every value is a stable, checkable fact.
 *  - Fuzzy facts carry a [lo, hi] range (sources differ, beta vs full release, with/without antenna…).
 *  - A pair is only ever asked if the two ranges are clearly apart (category minimum gap),
 *    so "it depends on the source" can never make you lose.
 */
import { CATEGORIES } from './data';
import type { Fact, FactCategory } from './facts';

export type CallCatId = string;
export type CallItem = Fact;
export type CallCategory = FactCategory;

/** All fact categories (from `./data`). */
export const CALL_CATEGORIES: CallCategory[] = CATEGORIES;

/** The range an item could honestly be in. */
export function rangeOf(c: CallCategory, it: CallItem): [number, number] {
  if (it.lo !== undefined || it.hi !== undefined) return [it.lo ?? it.v, it.hi ?? it.v];
  return c.scale === 'ratio' ? [it.v * (1 - c.tol), it.v * (1 + c.tol)] : [it.v, it.v];
}

/** How clearly apart two items are (bigger = easier). <= 0 / <= 1 means ranges overlap. */
export function gapOf(c: CallCategory, a: CallItem, b: CallItem): number {
  const [lo, hi] = a.v <= b.v ? [a, b] : [b, a];
  const low = rangeOf(c, lo)[1];
  const high = rangeOf(c, hi)[0];
  return c.scale === 'linear' ? high - low : high / Math.max(1e-9, low);
}

export function shownValue(c: CallCategory, it: CallItem): string {
  if (it.show) return it.show;
  if (c.scale === 'ratio' && it.lo !== undefined && it.hi !== undefined && it.lo !== it.hi) {
    const split = (s: string) => s.match(/^([\d.,]+)\s?(.*)$/) ?? [s, s, ''];
    const [, nl, ul] = split(c.fmt(it.lo));
    const fh = c.fmt(it.hi);
    // "4–7 t", "64–69M"; mixed units stay whole: "600 kg–1.5 t"
    return ul === split(fh)[2] ? `${nl}–${fh}` : `${c.fmt(it.lo)}–${fh}`;
  }
  return c.fmt(it.v);
}

export interface Pool { key: string; cat: CallCategory }
const ALL_POOLS: Pool[] = CALL_CATEGORIES.map((c) => ({ key: c.id, cat: c }));
const THEMED = new Map<ThemeId, Pool[]>();
/** The categories (tag-filtered) a theme draws from. Cached, so per-category tables are reused. */
export function poolsFor(theme: ThemeId = 'mixed'): Pool[] {
  const t = THEMES.find((x) => x.id === theme);
  if (!t?.pools) return ALL_POOLS;
  let pools = THEMED.get(theme);
  if (!pools) {
    pools = t.pools.map((p: ThemePool) => {
      const base = CALL_CATEGORIES.find((c) => c.id === p.cat)!;
      const items = p.tags ? base.items.filter((it) => it.tag && p.tags!.includes(it.tag)) : base.items;
      return { key: `${p.cat}:${(p.tags ?? []).join('+')}`, cat: { ...base, items } };
    });
    THEMED.set(theme, pools);
  }
  return pools;
}
