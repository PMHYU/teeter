/** POST /api/report  { day, device, item, note }  "This fact looks wrong." Reviewed in the Supabase table editor. */
import { configured, count, insert } from './_lib/db.js';
import { body, isDay, isDevice, json } from './_lib/http.js';

interface ReportBody { day?: unknown; device?: unknown; item?: unknown; note?: unknown }

export async function POST(req: Request): Promise<Response> {
  if (!configured()) return json({ error: 'not configured' }, 503);
  const b = await body<ReportBody>(req);
  if (!b || !isDay(b.day) || !isDevice(b.device) || typeof b.item !== 'string' || !b.item.trim() || b.item.length > 120) {
    return json({ error: 'bad request' }, 400);
  }
  const note = typeof b.note === 'string' ? b.note.trim().slice(0, 400) : null;
  // A few reports per device per day is plenty
  if ((await count('reports', `device=eq.${encodeURIComponent(b.device)}&day=eq.${b.day}`)) >= 10) return json({ error: 'too many' }, 429);
  await insert('reports', { day: b.day, device: b.device, item: b.item.trim(), note });
  return json({ ok: true });
}
