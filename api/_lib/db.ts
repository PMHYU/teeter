/**
 * Minimal Supabase (PostgREST) client for the functions. Uses the service role key, which only
 * exists in Vercel's environment variables (never in the browser bundle).
 */
declare const process: { env: Record<string, string | undefined> };

const URL = (process.env.SUPABASE_URL ?? '').replace(/\/$/, '');
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
/** Teeter keeps its tables in their own schema, so it can share a Supabase project with other apps. */
const SCHEMA = process.env.SUPABASE_SCHEMA || 'teeter';

export const configured = () => !!URL && !!KEY;

function headers(extra: Record<string, string> = {}): Record<string, string> {
  const h: Record<string, string> = {
    apikey: KEY,
    'Content-Type': 'application/json',
    // PostgREST picks the schema from these (reads use Accept-, writes and RPCs Content-Profile)
    'Accept-Profile': SCHEMA,
    'Content-Profile': SCHEMA,
    ...extra,
  };
  // Legacy JWT keys also go in Authorization; new sb_secret_ keys only need apikey
  if (KEY.startsWith('eyJ')) h.Authorization = `Bearer ${KEY}`;
  return h;
}

/** Insert rows. With ignoreDuplicates, returns how many were actually new. */
export async function insert(table: string, rows: object | object[], o: { ignoreDuplicates?: boolean } = {}): Promise<number> {
  const prefer = ['return=representation', o.ignoreDuplicates ? 'resolution=ignore-duplicates' : ''].filter(Boolean).join(',');
  const res = await fetch(`${URL}/rest/v1/${table}${o.ignoreDuplicates ? '?on_conflict=day,device' : ''}`, {
    method: 'POST',
    headers: headers({ Prefer: prefer }),
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`insert ${table}: ${res.status} ${await res.text()}`);
  const out = (await res.json()) as unknown[];
  return out.length;
}

export async function rpc<T>(fn: string, args: object): Promise<T> {
  const res = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: headers(), body: JSON.stringify(args) });
  if (!res.ok) throw new Error(`rpc ${fn}: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

/** Row count for a PostgREST filter, e.g. count('reports', 'device=eq.x&day=eq.3'). */
export async function count(table: string, filter: string): Promise<number> {
  const res = await fetch(`${URL}/rest/v1/${table}?select=id&${filter}`, { method: 'HEAD', headers: headers({ Prefer: 'count=exact' }) });
  const range = res.headers.get('content-range') ?? '*/0';
  return Number(range.split('/')[1]) || 0;
}
