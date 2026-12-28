import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTENT_HASH, buildDailyClimb } from '../src/content/trueTower';
import { dayNumber } from '../src/core/daily';

describe('server bundle', () => {
  it('api/_lib/core.mjs is built from the current facts (run npm run build:api)', async () => {
    const core = await import('../api/_lib/core.mjs');
    expect(core.CONTENT_HASH).toBe(CONTENT_HASH);
  });
});

describe('POST /api/run', () => {
  const calls: { url: string; body: unknown; schema: string[] }[] = [];
  beforeEach(() => {
    vi.stubEnv('SUPABASE_URL', 'https://db.test');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'sb_secret_test');
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      const body = init.body ? JSON.parse(String(init.body)) : null;
      const h = init.headers as Record<string, string>;
      calls.push({ url, body, schema: [h['Accept-Profile'], h['Content-Profile']] });
      if (url.includes('/rpc/beat_count')) return new Response(JSON.stringify([{ players: 40, below: 30 }]));
      if (url.includes('/rpc/day_stats')) return new Response(JSON.stringify([{ players: 40, true_towers: 4 }]));
      return new Response(JSON.stringify([body]), { status: 201 });
    });
    vi.resetModules();
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); calls.length = 0; });

  const post = async (payload: object) => {
    const { POST } = await import('../api/run');
    return POST(new Request('https://x.test/api/run', { method: 'POST', body: JSON.stringify(payload) }));
  };

  it('stores the height the server computed, not one the client claims', async () => {
    const day = dayNumber();
    const orders = buildDailyClimb(day).stages.map((s) => s.truth.map((t) => t.name));
    const res = await post({ day, device: 'device-1234', hash: CONTENT_HASH, orders, height: 9999 });
    expect(res.status).toBe(200);
    const out = await res.json();
    const stored = calls.find((c) => c.url.includes('/rest/v1/runs'))!.body as { height: number; true_tower: boolean };
    expect(stored.height).toBe(out.height);
    expect(stored.height).toBeLessThan(200);
    expect(stored.true_tower).toBe(true);
    expect(out.beat).toBe(77);
    expect(out.trueTowerPct).toBe(10);
    // Its own schema, so it can share a Supabase project with other apps
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(c.schema).toEqual(['teeter', 'teeter']);
  });

  it('rejects fake items, other days and stale content', async () => {
    const day = dayNumber();
    const orders = buildDailyClimb(day).stages.map((s) => s.truth.map((t) => t.name));
    orders[0][0] = 'Not a real item';
    expect((await post({ day, device: 'device-1234', hash: CONTENT_HASH, orders })).status).toBe(422);
    expect((await post({ day: day + 5, device: 'device-1234', hash: CONTENT_HASH, orders })).status).toBe(400);
    expect((await post({ day, device: 'device-1234', hash: 'old', orders })).status).toBe(409);
    expect((await post({ day, device: 'x', hash: CONTENT_HASH, orders })).status).toBe(400);
    expect(calls.some((c) => c.url.includes('/rest/v1/runs'))).toBe(false);
  });
});
