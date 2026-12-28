/**
 * POST /api/run  { day, device, hash, orders: string[][] }
 * Rebuilds the day's climb and re-judges the stacking orders with the game's own code: the
 * height is computed here, never taken from the client. One result per device per day.
 */
import { buildDailyClimb, CONTENT_HASH, dayNumber, scoreRun } from './_lib/core.mjs';
import { configured, insert, rpc } from './_lib/db.js';
import { body, isDay, isDevice, json, MIN_PLAYERS, nearToday } from './_lib/http.js';

interface RunBody { day?: unknown; device?: unknown; hash?: unknown; orders?: unknown }

export async function POST(req: Request): Promise<Response> {
  if (!configured()) return json({ error: 'not configured' }, 503);
  const b = await body<RunBody>(req);
  if (!b || !isDay(b.day) || !isDevice(b.device) || !Array.isArray(b.orders)) return json({ error: 'bad request' }, 400);
  if (!nearToday(b.day, dayNumber())) return json({ error: 'not today' }, 400);
  // The facts changed (a fix was deployed) since this player's climb was built: it can't be re-judged fairly
  if (b.hash !== CONTENT_HASH) return json({ ok: false, stale: true }, 409);
  const orders = b.orders as unknown[];
  if (!orders.every((o) => Array.isArray(o) && o.length <= 8 && o.every((n) => typeof n === 'string' && n.length <= 120))) {
    return json({ error: 'bad request' }, 400);
  }
  const score = scoreRun(buildDailyClimb(b.day), orders as string[][]);
  if (!score) return json({ error: 'invalid run' }, 422);
  const fresh = await insert('runs', {
    day: b.day, device: b.device, orders, height: score.height, outcome: score.outcome,
    true_tower: score.trueTower, cracks: score.cracks, sharp: score.sharp,
  }, { ignoreDuplicates: true });
  const [{ players, below }] = await rpc<{ players: number; below: number }[]>('beat_count', { d: b.day, h: score.height });
  const enough = players >= MIN_PLAYERS;
  const stats = enough ? (await rpc<{ players: number; true_towers: number }[]>('day_stats', { d: b.day }))[0] : null;
  return json({
    ok: true,
    duplicate: fresh === 0,
    height: score.height,
    players: enough ? players : null,
    beat: enough ? Math.round((100 * below) / Math.max(1, players - 1)) : null,
    trueTowerPct: stats ? Math.round((100 * stats.true_towers) / stats.players) : null,
  });
}
