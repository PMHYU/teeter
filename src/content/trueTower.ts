/**
 * THE TRUE TOWER: today's puzzle. A hand of items from one category; you stack them
 * "biggest at the bottom" without seeing their sizes. On reveal each block takes its true
 * width, and physics (overhang) judges the order.
 */
import { hashString, Rng } from '../core/rng';
import { CALL_CATEGORIES, gapOf, poolsFor, shownValue, type CallCategory, type CallItem } from './callIt';
import { themeFor, type ThemeId } from './themes';

/** Cards in today's hand. */
export const HAND = 7;
/** You may reveal once at least this many blocks are stacked. */
export const MIN_REVEAL = 3;
/** Every block's height (m); a SHARP fit grows to SHARP_H. */
export const BLOCK_H = 1.4;
export const SHARP_H = 2.0;
/** Fits this close (edge to edge) to the block below are SHARP. */
export const SHARP_GAP = { linear: 3, ratio: 1.35 } as const;
/** A tip cracks the tower; this many cracks bring it all down. */
export const MAX_CRACKS = 3;

export interface StageSpec {
  cards: number;
  /** Neighbour gap band [min, max] in the true order: min keeps it honest, max keeps it hard. */
  ratio: [number, number];
  linear: [number, number];
  summit?: boolean;
}

/** The daily climb: four stages, each harder, the Summit on today's theme. */
export const STAGES: StageSpec[] = [
  { cards: 4, ratio: [2, 6], linear: [8, 20] },
  { cards: 5, ratio: [1.6, 3], linear: [5, 12] },
  { cards: 6, ratio: [1.3, 2.2], linear: [3, 8] },
  { cards: 7, ratio: [1.25, 1.8], linear: [3, 6], summit: true },
];
/** Width of an unrevealed block, and the true-width range. */
export const MYSTERY_W = 3.0;
export const MIN_W = 1.4;
export const MAX_W = 4.4;
/** An overhang (per side, m) up to this wobbles but holds; more tips. */
export const WOBBLE_MAX = 0.25;
/** Neighbours in the true order are always at least this far apart (edge to edge, honest ranges). */
export const APART = { linear: 4, ratio: 1.5 } as const;


export interface TTItem {
  name: string;
  sub?: string;
  /** The value as shown on reveal ("150 t", "1972"). */
  shown: string;
  /** 0 = belongs at the very bottom. */
  rank: number;
  /** True block width (m). */
  width: number;
  item: CallItem;
}

export interface TTPuzzle {
  cat: CallCategory;
  rule: string;
  short: string;
  /** Shuffled: the order cards appear in your hand. */
  hand: TTItem[];
  /** Bottom → top. */
  truth: TTItem[];
}

/** Bigger key = belongs lower. */
function keyOf(c: CallCategory, it: CallItem): number {
  return c.pick === 'high' ? Math.log(it.v) : -it.v;
}

function apart(c: CallCategory, a: CallItem, b: CallItem, k: number): boolean {
  const need = c.scale === 'linear' ? APART.linear * k + (1 - k) * 3 : Math.pow(APART.ratio, k) * Math.pow(1.25, 1 - k);
  return gapOf(c, a, b) >= need;
}

/**
 * Pick `n` items as a chain down the true order where each neighbour gap sits in the band:
 * never closer than the band's min (honest), rarely much further (hard). Widens if it must.
 */
const WIDEN = [1, 1.4, 2, 3, 4.5, 7, 1e6];
const STEP_BUDGET = 3000;

/** Per category: items sorted biggest-key first, and the edge-to-edge gap between every pair. */
interface Table { sorted: CallItem[]; key: Float64Array; gap: Float64Array }
const TABLES = new WeakMap<CallItem[], Table>();
function tableOf(c: CallCategory): Table {
  let t = TABLES.get(c.items);
  if (!t) {
    const sorted = c.items.slice().sort((a, b) => keyOf(c, b) - keyOf(c, a));
    const n = sorted.length;
    const gap = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) gap[i * n + j] = gapOf(c, sorted[i], sorted[j]);
    t = { sorted, key: Float64Array.from(sorted, (it) => keyOf(c, it)), gap };
    TABLES.set(c.items, t);
  }
  return t;
}

/**
 * Pick `n` items as a chain down the true order where each neighbour gap sits in the band:
 * never closer than the band's min (honest), rarely much further (hard). Widens up to `maxWiden`.
 */
function pickChain(rng: Rng, c: CallCategory, n: number, band: [number, number], skip?: Set<string>, maxWiden = 1e6): CallItem[] | null {
  const { sorted, key, gap } = tableOf(c);
  const N = sorted.length;
  const live: number[] = [];
  for (let i = 0; i < N; i++) if (!skip?.has(sorted[i].name)) live.push(i);
  if (live.length < n) return null;
  const [lo, hi0] = band;
  for (const widen of WIDEN.filter((w) => w <= maxWiden)) {
    const hi = c.scale === 'linear' ? hi0 + (widen === 1e6 ? 1e6 : (widen - 1) * 8) : hi0 * widen;
    // Depth-first with random order and a step budget: finds a chain whenever one exists nearby
    let steps = 0;
    const chain: number[] = [];
    const dfs = (): boolean => {
      if (chain.length === n) return true;
      if (++steps > STEP_BUDGET) return false;
      const last = chain[chain.length - 1];
      const ok: number[] = [];
      const row = last * N;
      for (let q = 0; q < live.length; q++) {
        const j = live[q];
        if (j <= last) continue;
        const gv = gap[row + j];
        if (gv >= lo && gv <= hi && key[j] < key[last]) ok.push(j);
      }
      // Inside the band: any order. Widened (sparse category): closest first, so it stays as hard as the data allows
      const jitter = (j: number) => (c.scale === 'linear' ? gap[last * N + j] + rng.next() * 3 : Math.log(gap[last * N + j]) + rng.next() * 0.25);
      const next = widen === 1 ? rng.shuffle(ok) : ok.map((j) => ({ j, k: jitter(j) })).sort((x, y) => x.k - y.k).map((x) => x.j);
      for (const j of next) {
        chain.push(j);
        if (dfs()) return true;
        chain.pop();
        if (steps > STEP_BUDGET) return false;
      }
      return false;
    };
    for (const start of rng.shuffle(live.slice(0, Math.max(1, live.length - n + 1)))) {
      chain.length = 0;
      chain.push(start);
      if (dfs()) return chain.map((i) => sorted[i]);
      if (steps > STEP_BUDGET) break;
    }
  }
  return null;
}

/** Pick `n` items that are pairwise clearly apart, so the true order is never in doubt. */
function pickItems(rng: Rng, c: CallCategory, n: number): CallItem[] | null {
  for (const k of [1, 1, 1, 0.5, 0]) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const chosen: CallItem[] = [];
      for (const it of rng.shuffle(c.items.slice())) {
        if (chosen.every((o) => o.name !== it.name && apart(c, o, it, k))) chosen.push(it);
        if (chosen.length === n) return chosen;
      }
    }
  }
  return null;
}

function puzzleOf(rng: Rng, c: CallCategory, items: CallItem[]): TTPuzzle {
  {
    const truth = items.slice().sort((a, b) => keyOf(c, b) - keyOf(c, a));
    const kHi = keyOf(c, truth[0]);
    const kLo = keyOf(c, truth[truth.length - 1]);
    const tt: TTItem[] = truth.map((it, rank) => ({
      name: it.name,
      sub: it.sub,
      shown: shownValue(c, it),
      rank,
      width: MIN_W + ((keyOf(c, it) - kLo) / Math.max(1e-9, kHi - kLo)) * (MAX_W - MIN_W),
      item: it,
    }));
    return { cat: c, rule: c.rule, short: c.short, hand: rng.shuffle(tt.slice()), truth: tt };
  }
}

export function buildTower(rng: Rng, theme: ThemeId = 'mixed', n = HAND): TTPuzzle {
  for (const pool of rng.shuffle(poolsFor(theme).slice())) {
    const items = pickItems(rng, pool.cat, n);
    if (items) return puzzleOf(rng, pool.cat, items);
  }
  throw new Error(`TRUE TOWER: no puzzle for theme ${theme}`);
}

export interface Climb {
  stages: (TTPuzzle & { spec: StageSpec })[];
}

type Staged = TTPuzzle & { spec: StageSpec };

/**
 * One stage: the first category (in random order) that has a chain avoiding `recent`, as close
 * to the band as possible. Steps down from "fresh and tight" to "anything that stands" so a
 * day can never fail to build.
 */
function pickStage(rng: Rng, spec: StageSpec, pools: { cat: CallCategory }[], recent: Set<string>[], taken: Set<string>): Staged | null {
  // Categories with more unseen items come up more often, so every item gets its turn
  // (weighted shuffle: key = u^(1/w), biggest first)
  const first = recent[0] ?? new Set<string>();
  const order = pools
    .map((p) => ({ p, k: Math.pow(rng.next(), 1 / Math.max(0.5, p.cat.items.filter((it) => !first.has(it.name) && !taken.has(it.name)).length)) }))
    .sort((x, y) => y.k - x.k)
    .map((x) => x.p);
  for (const maxWiden of [2, 1e6]) {
    for (const r of recent) {
      const skip = new Set([...r, ...taken]);
      for (const pool of order) {
        const items = pickChain(rng, pool.cat, spec.cards, spec[pool.cat.scale], skip, maxWiden);
        if (items) return { ...puzzleOf(rng, pool.cat, items), spec };
      }
    }
  }
  return null;
}

/**
 * A climb: the Summit on the theme, the three stages below it from other categories, each
 * a different family (never "oldest" twice in one climb). `recent` = names to avoid, strictest
 * first (e.g. [last 45 days, last 14 days]); an empty set is always tried last.
 */
export function buildClimb(rng: Rng, theme: ThemeId = 'mixed', recent: Set<string>[] = []): Climb {
  const tiers = [...recent, new Set<string>()];
  const taken = new Set<string>();
  const summit = pickStage(rng, STAGES[STAGES.length - 1], poolsFor(theme), tiers, taken);
  if (!summit) throw new Error(`TRUE TOWER: no summit for theme ${theme}`);
  summit.truth.forEach((t) => taken.add(t.name));
  const families = new Set<string>([summit.cat.family]);
  const used = new Set<string>([summit.cat.id]);
  let yearCount = summit.cat.family === 'year' ? 1 : 0;
  const stages: Staged[] = [];
  for (const spec of STAGES.slice(0, -1)) {
    // One category per family, except years (eight categories): at most two of those
    const fresh = poolsFor('mixed').filter((p) => !used.has(p.cat.id) && (p.cat.family === 'year' ? yearCount < 2 : !families.has(p.cat.family)));
    const made = pickStage(rng, spec, fresh.length ? fresh : poolsFor('mixed').filter((p) => p.cat.id !== summit.cat.id), tiers, taken);
    if (!made) throw new Error('TRUE TOWER: no stage');
    families.add(made.cat.family);
    used.add(made.cat.id);
    if (made.cat.family === 'year') yearCount++;
    made.truth.forEach((t) => taken.add(t.name));
    stages.push(made);
  }
  stages.push(summit);
  return { stages };
}

/** No item comes back within this many days (falls back to SHORT_COOLDOWN, then none, if a category runs dry). */
export const COOLDOWN = 45;
export const SHORT_COOLDOWN = 14;
/** Day 1 = launch. Days are generated in order from here, so each day knows what came before. */
const FIRST_DAY = 1;
const daily = new Map<number, Climb>();
/** Names used per official day: all the cooldown needs (can be seeded from a saved snapshot). */
const usedByDay = new Map<number, string[]>();

export function seedForDay(day: number, theme: ThemeId): number {
  return hashString(`teeter-climb-${day}-${theme}`);
}

/** Changes whenever any fact changes, so a saved history snapshot is only reused for the same content. */
export const CONTENT_HASH: string = (() => {
  let h = 0;
  for (const c of CALL_CATEGORIES) for (const it of c.items) h = (Math.imul(h ^ hashString(`${c.id}|${it.name}|${it.v}|${it.lo}|${it.hi}|${it.tag}`), 16777619) + 1) | 0;
  return `${CALL_CATEGORIES.length}.${(h >>> 0).toString(36)}`;
})();

function buildOne(d: number): Climb {
  const long = new Set<string>(), short = new Set<string>();
  for (let k = 1; k <= COOLDOWN; k++) {
    for (const n of usedByDay.get(d - k) ?? []) {
      long.add(n);
      if (k <= SHORT_COOLDOWN) short.add(n);
    }
  }
  const theme = themeFor(d).id;
  const climb = buildClimb(new Rng(seedForDay(d, theme)), theme, [long, short]);
  usedByDay.set(d, climb.stages.flatMap((s) => s.truth.map((t) => t.name)));
  daily.set(d, climb);
  return climb;
}

/**
 * The official climb for a day: the same for everyone, and no item seen in the last
 * COOLDOWN days. Deterministic: a day only depends on the names used in the COOLDOWN days
 * before it, so generation walks forward from the latest point whose window is known
 * (launch, or a saved snapshot), a few ms per day, memoised.
 */
export function buildDailyClimb(day: number): Climb {
  const hit = daily.get(day);
  if (hit) return hit;
  if (day < FIRST_DAY) {
    const theme = themeFor(day).id;
    return buildClimb(new Rng(seedForDay(day, theme)), theme);
  }
  // Walk back to a day whose whole window is known
  let start = day;
  for (;;) {
    let missing = -1;
    for (let x = Math.max(FIRST_DAY, start - COOLDOWN); x < start; x++) if (!usedByDay.has(x)) { missing = x; break; }
    if (missing < 0) break;
    start = missing;
  }
  for (let d = start; d < day; d++) if (!usedByDay.has(d)) buildOne(d);
  return buildOne(day);
}

export interface HistorySnapshot { hash: string; days: Record<number, string[]> }

/** The names of the COOLDOWN days up to `day` (inclusive), for saving. */
export function historySnapshot(day: number): HistorySnapshot {
  const days: Record<number, string[]> = {};
  for (let d = Math.max(FIRST_DAY, day - COOLDOWN + 1); d <= day; d++) {
    const n = usedByDay.get(d);
    if (n) days[d] = n;
  }
  return { hash: CONTENT_HASH, days };
}

/** Reuse a saved snapshot (ignored if the facts changed since). */
export function seedHistory(snap: HistorySnapshot | null | undefined): boolean {
  if (!snap || snap.hash !== CONTENT_HASH || !snap.days) return false;
  for (const [d, names] of Object.entries(snap.days)) {
    if (Array.isArray(names) && !usedByDay.has(+d)) usedByDay.set(+d, names.map(String));
  }
  return true;
}

/** A fit is SHARP when the block below it was a close call. */
export function isSharp(c: CallCategory, below: CallItem, above: CallItem): boolean {
  const g = gapOf(c, below, above);
  return c.scale === 'linear' ? g <= SHARP_GAP.linear : g <= SHARP_GAP.ratio;
}

export interface StageScore {
  /** Height of each placed block after the reveal (0 if it fell). */
  heights: number[];
  sharp: boolean[];
  height: number;
  trueTower: boolean;
}

/** Score a revealed stage: standing blocks count, SHARP fits are taller, a clean full Summit doubles. */
export function scoreStage(c: CallCategory, placed: TTItem[], j: Judged, spec: StageSpec): StageScore {
  const sharp = placed.map((p, i) => i > 0 && j.fits[i] === 'fit' && isSharp(c, placed[i - 1].item, p.item));
  const heights: number[] = placed.map((_, i) => (j.fits[i] === 'fit' || j.fits[i] === 'wobble' ? (sharp[i] ? SHARP_H : BLOCK_H) : 0));
  const trueTower = !!spec.summit && j.clean && placed.length === spec.cards;
  const raw = heights.reduce((a, b) => a + b, 0);
  return { heights, sharp, height: Math.round(raw * (trueTower ? 2 : 1) * 10) / 10, trueTower };
}

export type Fit = 'fit' | 'wobble' | 'tip' | 'fallen';

export interface Judged {
  fits: Fit[];
  /** Blocks still standing after the reveal. */
  standing: number;
  /** Index of the block that tipped, if any. */
  tipAt: number | null;
  /** Every placed block fit. */
  clean: boolean;
}

/** Judge a stack (widths bottom → top). The first block sits on the ground; each next one on the narrowest block below it. */
export function judge(widths: number[]): Judged {
  const fits: Fit[] = [];
  let tipAt: number | null = null;
  // A block rests on the narrowest support beneath it: mistakes compound
  let support = Infinity;
  for (let i = 0; i < widths.length; i++) {
    if (tipAt !== null) { fits.push('fallen'); continue; }
    if (i === 0) { fits.push('fit'); support = widths[0]; continue; }
    const over = (widths[i] - support) / 2;
    support = Math.min(support, widths[i]);
    if (over <= 1e-9) fits.push('fit');
    else if (over <= WOBBLE_MAX) fits.push('wobble');
    else { fits.push('tip'); tipAt = i; }
  }
  const standing = tipAt ?? widths.length;
  return { fits, standing, tipAt, clean: fits.every((f) => f === 'fit') };
}

export interface Score {
  height: number;
  trueTower: boolean;
}

/** Standing height; a TRUE TOWER (all cards, all fit) doubles it. */
export function scoreOf(j: Judged, placed: number, hand = HAND): Score {
  const trueTower = j.clean && placed === hand;
  const height = Math.round(j.standing * BLOCK_H * (trueTower ? 2 : 1) * 10) / 10;
  return { height, trueTower };
}
