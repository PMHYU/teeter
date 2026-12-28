/**
 * The fact model. Every category lives in its own file under `./data/`, every item has a
 * reference source (its group's or its own), and fuzzy facts carry an honest [lo, hi] range.
 *
 * Honesty rules (enforced by tests/facts.test.ts):
 *  - Only stable, checkable facts: no follower counts, prices, or anything that drifts monthly.
 *  - Where sources disagree, the range covers them, and a pair is only ever stacked as
 *    neighbours if their ranges are clearly apart, so "it depends on the source" never loses.
 *  - Titles as plain text only: no lyrics, logos, or characters.
 */

/** Categories in one family feel alike ("Oldest at the bottom"): a climb uses each family once. */
export type Family = 'year' | 'height' | 'length' | 'size' | 'count' | 'speed' | 'mass' | 'life' | 'heat' | 'depth';

export interface Fact {
  name: string;
  /** Small grey line under the name ("console", "river"). */
  sub?: string;
  v: number;
  lo?: number;
  hi?: number;
  /** Override the shown value ("2009 (alpha)"). */
  show?: string;
  /** Theme filter. */
  tag?: string;
  /** Reference for this value: a URL, or WIKI = this item's own Wikipedia article. */
  src: string;
  /** Wikipedia article title when it differs from the name. */
  wiki?: string;
}

/** Source sentinel: the item's own English Wikipedia article (title = `wiki` ?? `name`). */
export const WIKI = 'wiki';

export function sourceUrl(f: Fact): string {
  if (f.src !== WIKI) return f.src;
  return `https://en.wikipedia.org/wiki/${encodeURIComponent((f.wiki ?? f.name).replace(/ /g, '_'))}`;
}

export interface FactCategory {
  id: string;
  family: Family;
  /** The stacking rule shown on the brief. */
  rule: string;
  /** "Which is the <short>?" */
  short: string;
  /** Pairwise question (the old CALL IT game). */
  question: string;
  /** The right call is the lower value ('low', e.g. older) or the higher one. */
  pick: 'low' | 'high';
  /** 'linear': gap = difference (years, °C). 'ratio': gap = how many times bigger. */
  scale: 'linear' | 'ratio';
  /** Default ± tolerance (fraction) for items without an explicit range (ratio scale only). */
  tol: number;
  fmt(v: number): string;
  items: Fact[];
}

export interface RowExtra {
  sub?: string;
  show?: string;
  tag?: string;
  src?: string;
  wiki?: string;
}

/** [name, v] · [name, v, lo, hi] · [name, v, lo, hi, extra] · [name, v, extra] */
export type Row =
  | [string, number]
  | [string, number, RowExtra]
  | [string, number, number, number]
  | [string, number, number, number, RowExtra];

/** A group of rows sharing a source and (optionally) a sub label and tag. */
export function g(defaults: RowExtra & { src: string }, rows: Row[]): Fact[] {
  return rows.map((r) => {
    const [name, v] = r;
    let lo: number | undefined, hi: number | undefined, extra: RowExtra = {};
    if (typeof r[2] === 'number') {
      lo = r[2];
      hi = r[3] as number;
      extra = (r[4] as RowExtra | undefined) ?? {};
    } else if (r[2]) extra = r[2];
    const f: Fact = { name, v, src: defaults.src, ...stripUndef({ sub: defaults.sub, tag: defaults.tag, lo, hi }), ...stripUndef(extra) } as Fact;
    return f;
  });
}

function stripUndef<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export function category(c: FactCategory): FactCategory {
  return c;
}

// ------------------------------------------------------------------ formatting
const NF = new Map<number, Intl.NumberFormat>();
/** en-US grouping ("1,234.5"); formatters are cached (toLocaleString is slow). */
export const num = (v: number, d = 0) => {
  let f = NF.get(d);
  if (!f) NF.set(d, (f = new Intl.NumberFormat('en-US', { maximumFractionDigits: d })));
  return f.format(v);
};
export const fmtYear = (v: number) => (v < 0 ? `${num(-v)} BC` : v < 1000 ? `${v} AD` : String(v));
export const fmtKm2 = (v: number) => (v >= 1e6 ? `${num(v / 1e6, 2)}M km²` : v >= 1e3 ? `${num(v / 1e3, 0)}K km²` : `${num(v, 2)} km²`);
export const fmtPeople = (m: number) => (m >= 1 ? `${num(m, m < 10 ? 1 : 0)}M` : m >= 0.001 ? `${num(m * 1000, 0)}K` : `${num(m * 1e6, 0)}`);
export const fmtKg = (v: number) => (v >= 1000 ? `${num(v / 1000, 1)} t` : v >= 1 ? `${num(v, 0)} kg` : `${num(v * 1000, 0)} g`);
export const fmtLife = (v: number) => (v >= 1 ? `${num(v, 0)} yrs` : v >= 1 / 12 ? `${num(v * 12, 0)} months` : `${num(v * 365, 0)} days`);
export const fmtKmh = (v: number) => `${num(v, v < 1 ? 2 : 0)} km/h`;
export const fmtM = (v: number) => `${num(v, v < 20 ? 1 : 0)} m`;
export const fmtKm = (v: number) => (v >= 1e9 ? `${num(v / 1e9, 2)}B km` : v >= 1e6 ? `${num(v / 1e6, 1)}M km` : `${num(v, v < 10 ? 1 : 0)} km`);
export const fmtC = (v: number) => `${num(v, 0)} °C`;
export const fmtSeats = (v: number) => `${num(v / 1000, v < 10000 ? 1 : 0)}K seats`;
