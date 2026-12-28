/**
 * GET /api/day/:n  Today's crowd: players, average height, % TRUE TOWER, % collapsed.
 * Nothing is shown until MIN_PLAYERS have played (no thin or fake-looking numbers). CDN-cached 60 s.
 */
import { configured, rpc } from '../_lib/db.js';
import { isDay, json, MIN_PLAYERS } from '../_lib/http.js';

export async function GET(req: Request): Promise<Response> {
  if (!configured()) return json({ error: 'not configured' }, 503);
  const n = Number(new URL(req.url).pathname.split('/').pop());
  if (!isDay(n)) return json({ error: 'bad day' }, 400);
  const [s] = await rpc<{ players: number; avg_height: number; true_towers: number; collapsed: number }[]>('day_stats', { d: n });
  const cache = { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' };
  if (!s || s.players < MIN_PLAYERS) return json({ day: n, enough: false }, 200, cache);
  return json({
    day: n,
    enough: true,
    players: s.players,
    avgHeight: Number(s.avg_height),
    trueTowerPct: Math.round((100 * s.true_towers) / s.players),
    collapsedPct: Math.round((100 * s.collapsed) / s.players),
  }, 200, cache);
}
