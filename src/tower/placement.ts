/**
 * DROP IT: how well a released block landed on the tower.
 *  - perfect: within PERFECT_TOL of the top's center → snaps dead center, heals the tower
 *  - good: its center is still over the top block → stays offset, damage grows with the offset
 *  - miss: its center is past the edge → topples off, the block is lost
 */
export type DropKind = 'perfect' | 'good' | 'miss';

export interface DropResult {
  kind: DropKind;
  /** Signed offset from the top's center (meters, before snapping). */
  offset: number;
  damage: number;
  heal: number;
}

export const PERFECT_TOL = 0.25;
export const PERFECT_HEAL = 8;
export const MISS_DAMAGE = 15;
export const MAX_GOOD_DAMAGE = 30;

export function classifyDrop(offset: number, supportW: number): DropResult {
  const a = Math.abs(offset);
  const half = supportW / 2;
  if (a <= PERFECT_TOL) return { kind: 'perfect', offset, damage: 0, heal: PERFECT_HEAL };
  if (a > half) return { kind: 'miss', offset, damage: MISS_DAMAGE, heal: 0 };
  const k = (a - PERFECT_TOL) / Math.max(0.01, half - PERFECT_TOL);
  return { kind: 'good', offset, damage: Math.round(MAX_GOOD_DAMAGE * k * k), heal: 0 };
}

/** Swing for the aim phase: wider and faster each floor; bigger blocks swing a bit faster. */
export function swingFor(floorIdx: number, tierStep: number, summit: boolean) {
  const amp = 1.4 + floorIdx * 0.17 + (summit ? 0.3 : 0);
  const period = Math.max(1.35, 2.6 - floorIdx * 0.12 - tierStep * 0.1 - (summit ? 0.15 : 0));
  return { amp, period };
}
