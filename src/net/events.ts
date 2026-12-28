/**
 * A tiny, privacy-friendly funnel: named events with the day and the random device id, nothing
 * else (no names, no IP stored, no cookies). Batched and sent with sendBeacon when the page
 * hides, so it never slows the game. Also reports uncaught errors (capped per session).
 */
const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';
const ENABLED = !import.meta.env.DEV;

export type EventName =
  | 'title' | 'start' | 'resume' | 'stage' | 'reveal' | 'end' | 'share' | 'share_image' | 'stats' | 'howto' | 'played_view' | 'report' | 'error';

interface Ev { name: EventName; day: number; data?: Record<string, string | number | boolean> }

let device = '';
let queue: Ev[] = [];
let errors = 0;

export function initEvents(deviceId: string) {
  device = deviceId;
  if (!ENABLED) return;
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);
  const report = (msg: string, where: string) => {
    if (++errors > 5) return;
    track('error', 0, { msg: msg.slice(0, 200), where: where.slice(0, 120) });
    flush();
  };
  addEventListener('error', (e) => report(String(e.message), `${e.filename?.split('/').pop() ?? ''}:${e.lineno}:${e.colno}`));
  addEventListener('unhandledrejection', (e) => report(String((e.reason as Error)?.message ?? e.reason), 'promise'));
}

export function track(name: EventName, day: number, data?: Ev['data']) {
  if (!ENABLED || !device) return;
  queue.push({ name, day, data });
  if (queue.length >= 12) flush();
}

export function flush() {
  if (!queue.length) return;
  const body = JSON.stringify({ device, events: queue });
  queue = [];
  try {
    if (navigator.sendBeacon?.(`${BASE}/event`, new Blob([body], { type: 'application/json' }))) return;
    void fetch(`${BASE}/event`, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
  } catch {
    /* offline: drop it, analytics never matter more than the game */
  }
}
