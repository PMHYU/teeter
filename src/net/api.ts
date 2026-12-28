/**
 * Backend client. The game NEVER waits on the network: every call is
 * fire-and-forget with a short timeout, and failures are silent.
 */
const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';

async function call<T>(path: string, init?: RequestInit, timeoutMs = 4000): Promise<T | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(BASE + path, { ...init, signal: ctl.signal, headers: { 'Content-Type': 'application/json' } });
    if (!res.ok && res.status !== 409) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface RunResponse {
  ok: boolean;
  duplicate?: boolean;
  stale?: boolean;
  height?: number;
  /** null until enough people played today. */
  players: number | null;
  beat: number | null;
  trueTowerPct: number | null;
}

export interface DayStats { day: number; enough: boolean; players?: number; avgHeight?: number; trueTowerPct?: number; collapsedPct?: number }

const PENDING = 'teeter.pending';
interface Pending { day: number; device: string; hash: string; orders: string[][] }

/**
 * One official run: the order you stacked each stage in (item names, bottom first). The server
 * rebuilds the day's climb and re-judges these orders itself, so the height can't be faked.
 * If the network is down, it's kept and sent on the next visit.
 */
export async function submitRun(day: number, device: string, hash: string, orders: string[][]): Promise<RunResponse | null> {
  const p: Pending = { day, device, hash, orders };
  const res = await call<RunResponse>('/run', { method: 'POST', body: JSON.stringify(p) });
  if (!res) {
    try { localStorage.setItem(PENDING, JSON.stringify(p)); } catch { /* fine */ }
  }
  return res;
}

/** Resend a run that couldn't reach the server last time (if it's still within a day). */
export async function retryPending(today: number): Promise<void> {
  let p: Pending | null = null;
  try { p = JSON.parse(localStorage.getItem(PENDING) ?? 'null'); } catch { /* corrupt */ }
  if (!p) return;
  localStorage.removeItem(PENDING);
  if (Math.abs(p.day - today) > 1) return;
  await submitRun(p.day, p.device, p.hash, p.orders);
}

export function dayStats(day: number) {
  return call<DayStats>(`/day/${day}`, { method: 'GET' });
}

export function reportFact(day: number, device: string, item: string, note: string) {
  return call<{ ok: boolean }>('/report', { method: 'POST', body: JSON.stringify({ day, device, item, note }) });
}
