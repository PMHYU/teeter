import type { BuildSave } from '../render/city';
/** Versioned local save. Everything a player owns lives here (no account needed). */

export interface DayRecord {
  day: number;
  height: number;
  outcome: 'collapse' | 'bank' | 'topout';
  share: string;
  /** End card, so a return visit shows the same result. */
  title?: string;
  cls?: string;
  theme?: string;
  trueTower?: boolean;
  cells?: [string, string][];
  /** "You beat N% of today's builders", once enough people played. */
  beat?: number;
  /** The tower as built (floors), so your city can show it. */
  build?: BuildSave;
  /** Per stage, bottom first: what each block did (for the share card). */
  rows?: { fits: ('fit' | 'wobble' | 'tip' | 'fallen')[]; sharp: number }[];
}

/** A climb in progress: the committed stacking order of each revealed stage (resume after a reload). */
export interface RunProgress {
  day: number;
  /** Content version, so a fact fix mid-day can't resume into a different puzzle. */
  hash: string;
  orders: string[][];
  measureUsed: boolean;
}

export interface Save {
  v: 1;
  deviceId: string;
  best: number;
  /** TRUE TOWER personal best (its own scale). */
  tbest?: number;
  streak: number;
  lastDay: number;
  history: Record<number, DayRecord>;
  seen: Record<string, number>;
  settings: { sound: boolean; reducedMotion: boolean | null };
  run?: RunProgress | null;
}

/** Played days in a row ending today or yesterday, and the longest run ever. */
export function streaks(save: Save, today: number): { current: number; max: number } {
  const days = Object.keys(save.history).map(Number).sort((a, b) => a - b);
  let max = 0, run = 0, prev = -9;
  for (const d of days) {
    run = d === prev + 1 ? run + 1 : 1;
    max = Math.max(max, run);
    prev = d;
  }
  const last = days[days.length - 1];
  const current = last === today || last === today - 1 ? run : 0;
  return { current, max };
}

const KEY = 'teeter.save';

function fresh(): Save {
  const id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)) as string;
  return { v: 1, deviceId: id, best: 0, streak: 0, lastDay: 0, history: {}, seen: {}, settings: { sound: true, reducedMotion: null } };
}

export function load(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const data = JSON.parse(raw);
    if (data?.v !== 1) return fresh();
    return { ...fresh(), ...data, settings: { ...fresh().settings, ...data.settings } };
  } catch {
    return fresh();
  }
}

export function persist(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* private mode / quota: the game still works, it just won't remember */
  }
}
