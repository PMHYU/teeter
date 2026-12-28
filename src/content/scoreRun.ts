/**
 * Score a whole climb from nothing but the stacking orders, by the game's own rules. The server
 * uses this to re-judge every submitted run, so a height can't be faked: only knowing the facts
 * gets you higher.
 */
import { judge, MAX_CRACKS, MIN_REVEAL, scoreStage, type Climb } from './trueTower';

export interface RunScore {
  height: number;
  outcome: 'collapse' | 'topout';
  trueTower: boolean;
  cracks: number;
  sharp: number;
  stages: number;
}

/** null = not a possible run (unknown item, repeated item, too few or too many blocks, wrong length). */
export function scoreRun(climb: Climb, orders: string[][]): RunScore | null {
  if (!Array.isArray(orders) || orders.length < 1 || orders.length > climb.stages.length) return null;
  let locked = 0, cracks = 0, sharp = 0;
  for (let k = 0; k < orders.length; k++) {
    const st = climb.stages[k];
    const order = orders[k];
    if (!Array.isArray(order) || order.length < Math.min(MIN_REVEAL, st.spec.cards) || order.length > st.spec.cards) return null;
    if (new Set(order).size !== order.length) return null;
    const items = order.map((n) => st.hand.find((t) => t.name === n));
    if (items.some((t) => !t)) return null;
    const placed = items as NonNullable<(typeof items)[number]>[];
    const j = judge(placed.map((t) => t.width));
    const sc = scoreStage(st.cat, placed, j, st.spec);
    cracks += j.fits.filter((f) => f === 'tip').length;
    sharp += sc.sharp.filter(Boolean).length;
    const last = k === orders.length - 1;
    if (cracks >= MAX_CRACKS) {
      // The tower falls: only what the girders locked survives, and the run ends here
      if (!last) return null;
      return { height: round(locked), outcome: 'collapse', trueTower: false, cracks, sharp, stages: k + 1 };
    }
    if (st.spec.summit) {
      if (!last) return null;
      return { height: round(locked + sc.height), outcome: 'topout', trueTower: sc.trueTower, cracks, sharp, stages: k + 1 };
    }
    locked += sc.height;
  }
  // Stopped before the Summit without collapsing: a climb can't end that way
  return null;
}

const round = (h: number) => Math.round(h * 10) / 10;
