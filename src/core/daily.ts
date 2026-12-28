/** Daily puzzle numbering. Day #1 = launch day, in the player's local time (like Wordle). */

const LAUNCH = { y: 2026, m: 12, d: 11 };

function localMidnight(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function dayNumber(date = new Date()): number {
  const launch = new Date(LAUNCH.y, LAUNCH.m - 1, LAUNCH.d).getTime();
  // Round, so daylight-saving shifts (23h / 25h days) don't break the count.
  return Math.round((localMidnight(date) - launch) / 86_400_000) + 1;
}

export function dayKey(day: number): string {
  return `teeter-day-${day}`;
}

export function msUntilTomorrow(now = new Date()): number {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  return t - now.getTime();
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
