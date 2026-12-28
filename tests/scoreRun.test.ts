import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { scoreRun } from '../src/content/scoreRun';
import { buildDailyClimb, judge, MAX_CRACKS, MIN_REVEAL, scoreStage } from '../src/content/trueTower';

/** The game's own flow, step by step (as trueTowerGame plays it): girders lock, cracks end it. */
function playLikeTheGame(day: number, orders: string[][]) {
  const climb = buildDailyClimb(day);
  let locked = 0, cracks = 0;
  for (let k = 0; k < orders.length; k++) {
    const st = climb.stages[k];
    const items = orders[k].map((n) => st.hand.find((t) => t.name === n)!);
    const j = judge(items.map((t) => t.width));
    const sc = scoreStage(st.cat, items, j, st.spec);
    cracks += j.fits.filter((f) => f === 'tip').length;
    if (cracks >= MAX_CRACKS) return Math.round(locked * 10) / 10;
    if (st.spec.summit) return Math.round((locked + sc.height) * 10) / 10;
    locked += sc.height;
  }
  return null;
}

describe('server re-judging', () => {
  it('matches the game for 1,000 random climbs', () => {
    for (let s = 0; s < 1000; s++) {
      const rng = new Rng(s);
      const day = 1 + (s % 40);
      const climb = buildDailyClimb(day);
      const orders: string[][] = [];
      let cracks = 0;
      for (const st of climb.stages) {
        const n = rng.int(Math.min(MIN_REVEAL, st.spec.cards), st.spec.cards);
        // Mostly the truth with a few swaps, sometimes random
        let names = st.truth.map((t) => t.name);
        if (rng.chance(0.5)) names = rng.shuffle(names.slice());
        else if (rng.chance(0.6)) { const i = rng.int(0, names.length - 2); [names[i], names[i + 1]] = [names[i + 1], names[i]]; }
        const order = names.slice(0, n);
        orders.push(order);
        cracks += judge(order.map((nm) => st.hand.find((t) => t.name === nm)!.width)).fits.filter((f) => f === 'tip').length;
        if (cracks >= MAX_CRACKS) break;
      }
      const r = scoreRun(climb, orders);
      expect(r, `seed ${s}`).not.toBeNull();
      expect(r!.height, `seed ${s}`).toBe(playLikeTheGame(day, orders));
    }
  });

  it('rejects impossible runs', () => {
    const climb = buildDailyClimb(5);
    const truth = climb.stages.map((s) => s.truth.map((t) => t.name));
    expect(scoreRun(climb, truth)).not.toBeNull();
    expect(scoreRun(climb, truth)!.trueTower).toBe(true);
    expect(scoreRun(climb, truth.slice(0, 2))).toBeNull(); // stopped mid-climb
    expect(scoreRun(climb, [['Made up', ...truth[0].slice(1)], ...truth.slice(1)])).toBeNull();
    expect(scoreRun(climb, [[truth[0][0], truth[0][0], truth[0][1]], ...truth.slice(1)])).toBeNull();
    expect(scoreRun(climb, [truth[0].slice(0, 2), ...truth.slice(1)])).toBeNull(); // too few to reveal
    expect(scoreRun(climb, [...truth, truth[0]])).toBeNull();
  });
});
