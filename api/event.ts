/** POST /api/event  { device, events: [{ name, day, data }] }  The anonymous funnel (see src/net/events.ts). */
import { configured, insert } from './_lib/db.js';
import { body, isDevice, json } from './_lib/http.js';

const NAMES = new Set(['title', 'start', 'resume', 'stage', 'reveal', 'end', 'share', 'share_image', 'stats', 'howto', 'played_view', 'report', 'error']);

interface EventBody { device?: unknown; events?: unknown }

export async function POST(req: Request): Promise<Response> {
  if (!configured()) return json({ error: 'not configured' }, 503);
  const b = await body<EventBody>(req, 16000);
  if (!b || !isDevice(b.device) || !Array.isArray(b.events)) return json({ error: 'bad request' }, 400);
  const rows = (b.events as { name?: unknown; day?: unknown; data?: unknown }[])
    .slice(0, 20)
    .filter((e) => e && typeof e.name === 'string' && NAMES.has(e.name) && Number.isInteger(e.day))
    .map((e) => {
      const data = e.data && typeof e.data === 'object' && JSON.stringify(e.data).length <= 600 ? e.data : null;
      return { device: b.device, name: e.name, day: e.day, data };
    });
  if (rows.length) await insert('events', rows);
  return json({ ok: true, stored: rows.length });
}
