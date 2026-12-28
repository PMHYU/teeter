/**
 * npm run calendar [-- --from N --days 30 --stats]
 * Prints the official climbs (rule, items bottom→top with values) so you can check upcoming
 * content before it goes live. --stats checks a long run for repeats and soft (widened) days.
 */
import { CALL_CATEGORIES, gapOf } from '../src/content/callIt';
import { themeFor } from '../src/content/themes';
import { buildDailyClimb, COOLDOWN } from '../src/content/trueTower';
import { dayNumber } from '../src/core/daily';

const arg = (k: string, d: number) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? Number(process.argv[i + 1]) : d;
};
const stats = process.argv.includes('--stats');
const from = arg('from', Math.max(1, dayNumber()));
const days = arg('days', stats ? 1095 : 30);

const t0 = performance.now();
if (!stats) {
  for (let d = from; d < from + days; d++) {
    const c = buildDailyClimb(d);
    console.log(`\n#${d}  ${themeFor(d).name}`);
    for (const [i, s] of c.stages.entries()) {
      const gaps = s.truth.slice(1).map((t, j) => gapOf(s.cat, s.truth[j].item, t.item));
      const g = s.cat.scale === 'ratio' ? gaps.map((x) => x.toFixed(2) + '×') : gaps.map((x) => x.toFixed(0) + 'y');
      console.log(`  ${i + 1}. ${s.rule.padEnd(32)} ${s.truth.map((t) => `${t.name} (${t.shown})`).join(' < ')}`);
      console.log(`     gaps ${g.join(' ')}`);
    }
  }
} else {
  const last = new Map<string, number>();
  const repeatGaps: number[] = [];
  const catUse = new Map<string, number>();
  let soft = 0;
  for (let d = from; d < from + days; d++) {
    const c = buildDailyClimb(d);
    for (const s of c.stages) {
      catUse.set(s.cat.id, (catUse.get(s.cat.id) ?? 0) + 1);
      const gaps = s.truth.slice(1).map((t, j) => gapOf(s.cat, s.truth[j].item, t.item));
      const hi = s.cat.scale === 'ratio' ? s.spec.ratio[1] * 2 : s.spec.linear[1] + 8;
      if (gaps.some((x) => x > hi)) soft++;
      for (const t of s.truth) {
        const p = last.get(t.name);
        if (p !== undefined) repeatGaps.push(d - p);
        last.set(t.name, d);
      }
    }
  }
  repeatGaps.sort((a, b) => a - b);
  const q = (f: number) => repeatGaps[Math.floor(f * (repeatGaps.length - 1))];
  const items = CALL_CATEGORIES.reduce((n, c) => n + c.items.length, 0);
  console.log(`${CALL_CATEGORIES.length} categories, ${items} items, ${days} days from #${from}`);
  console.log(`repeat gap (days): min ${repeatGaps[0]} · p10 ${q(0.1)} · median ${q(0.5)} · under ${COOLDOWN}: ${repeatGaps.filter((x) => x < COOLDOWN).length}`);
  console.log(`stages wider than 2× the band: ${soft} of ${days * 4}`);
  console.log('category use:', [...catUse].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · '));
}
console.error(`(${(performance.now() - t0).toFixed(0)} ms)`);
