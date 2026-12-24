import { randomBytes } from 'node:crypto';
import { alarm } from './alarm';
import { q } from './db';

export const newId = (bytes = 12) => randomBytes(bytes).toString('base64url');

/** An error whose text is meant for the user. */
export class Say extends Error {
  constructor(message: string, readonly status = 400, readonly code?: string) {
    super(message);
  }
}

/** Wraps a route: requests that change something must come from this site, and only Say errors reach the reader. */
export const route = <A extends any[]>(fn: (req: Request, ...a: A) => Promise<Response | object>) => async (req: Request, ...a: A) => {
  try {
    if (req.method !== 'GET') {
      const origin = req.headers.get('origin');
      const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
      if (!origin || new URL(origin).host !== host) throw new Say('This request did not come from Worvane.', 403);
    }
    const r = await fn(req, ...a);
    return r instanceof Response ? r : Response.json(r, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    if (e instanceof Say) return Response.json({ error: e.message, code: e.code }, { status: e.status });
    void alarm('ROUTE ' + new URL(req.url).pathname.replace(/\/[\w-]{12,}/g, '/...'), e);
    return Response.json({ error: 'Something went wrong on our side. Please try again.' }, { status: 500 });
  }
};

export async function body(req: Request, most = 20_000): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > most) throw new Say('That is too long.', 413);
  try {
    const v = JSON.parse(text || '{}');
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  } catch {}
  throw new Say('That request could not be read.');
}
export const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** At most "most" uses of a key in "seconds". */
export async function limit(key: string, most: number, seconds: number) {
  const [r] = await q(
    `insert into limits (key, n, until) values ($1, 1, now() + $2 * interval '1 second')
     on conflict (key) do update set n = case when limits.until < now() then 1 else limits.n + 1 end, until = case when limits.until < now() then excluded.until else limits.until end
     returning n`,
    [key, seconds],
  );
  if (r.n > most) throw new Say('Too many tries. Wait a few minutes and try again.', 429);
}
export const ip = (h: Headers) => (h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0] ?? 'local').trim();

/** The address people see, also behind a proxy. */
export const originOf = (req: Request) => {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host;
  return `${req.headers.get('x-forwarded-proto') ?? (/^(localhost|127\.)/.test(host) ? 'http' : 'https')}://${host}`;
};
export const zone = (v: unknown) => {
  const s = str(v, 60);
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: s || 'UTC' });
    return s || 'UTC';
  } catch {
    return 'UTC';
  }
};
