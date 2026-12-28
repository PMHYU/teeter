/** Shared bits for the API functions: JSON responses, body parsing, input checks. */

export const MIN_PLAYERS = 20;

export function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });
}

export async function body<T>(req: Request, max = 8000): Promise<T | null> {
  const raw = await req.text();
  if (raw.length > max) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export const isDevice = (d: unknown): d is string => typeof d === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(d);
export const isDay = (d: unknown): d is number => Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 100000;

/** Players are in every time zone: today's sheet may be the server's yesterday or tomorrow. */
export const nearToday = (day: number, today: number) => Math.abs(day - today) <= 1;
