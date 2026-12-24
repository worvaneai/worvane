import { q, type Q } from '../core/db';
import { book } from '../onchain/receipts';
import { WORKERS } from './workers';

/** One line for every run that ended: which worker, whether it worked, how long, and the money. Nothing that leads to a person,
    so it stays when a task or an account is deleted, and the totals never go down. */
export const pulse = (t: Q, r: { worker: string; ok: boolean; secs: number; paid: number; back: number }) =>
  t('insert into pulse (worker, ok, secs, paid, back) values ($1, $2, $3, $4, $5)', [/^(my|pub):/.test(r.worker) ? 'own' : r.worker, r.ok, r.secs, Math.round(r.paid), Math.round(r.back)]);

const DAYS = 30;
const ORDER = ['team', ...Object.keys(WORKERS), 'own'];
export async function stats() {
  const [[all], byWorker, days, [now], lit, [rec], b] = await Promise.all([
    q(`select count(*) filter (where ok)::int as done, count(*) filter (where not ok)::int as failed, coalesce(percentile_cont(.5) within group (order by secs) filter (where ok), 0)::float8 as median, coalesce(sum(back), 0)::float8 as back, count(*) filter (where back > 0)::int as returned, min(at) as since, count(*) filter (where ok and at > now() - interval '1 day')::int as today from pulse`),
    q(`select worker, count(*) filter (where ok)::int as done, count(*) filter (where not ok)::int as failed, coalesce(percentile_cont(.5) within group (order by secs) filter (where ok), 0)::float8 as median from pulse group by 1`),
    q(`select to_char(at at time zone 'UTC', 'YYYY-MM-DD') as day, count(*)::int as n from pulse where ok and at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - $1 * interval '1 day' group by 1`, [DAYS - 1]),
    q(`select count(*) filter (where status = 'working')::int as working, count(*) filter (where status = 'watching')::int as watching from tasks`),
    q(`select distinct worker from pulse where at > now() - interval '1 day' union select distinct worker from tasks where status = 'working'`),
    q(`select (select count(*)::int from receipts) as receipts, (select count(*)::int from seals where status = 'done') as pages`),
    book(),
  ]);
  const at = new Date(), had = Object.fromEntries(days.map((d) => [d.day, d.n as number]));
  const active = new Set(lit.flatMap((r) => (r.worker === 'team' ? ['researcher', 'writer', 'studio', 'builder'] : [r.worker as string])));
  return {
    at: at.toISOString(), since: all.since ? new Date(all.since).toISOString() : null,
    done: all.done as number, failed: all.failed as number, median: Math.round(all.median), today: all.today as number, working: now.working as number, watching: now.watching as number,
    returned: { tasks: all.returned as number, usd: all.back / 1e6 },
    days: Array.from({ length: DAYS }, (_, i) => { const day = new Date(at.getTime() - (DAYS - 1 - i) * 864e5).toISOString().slice(0, 10); return { day, n: had[day] ?? 0 }; }),
    workers: ORDER.flatMap((id) => { const r = byWorker.find((x) => x.worker === id); return r ? [{ id, name: id === 'team' ? 'The team' : id === 'own' ? 'Own workers' : WORKERS[id as keyof typeof WORKERS].name, done: r.done as number, failed: r.failed as number, median: Math.round(r.median) }] : []; }).sort((x, y) => y.done - x.done),
    lit: [...active].filter((id) => Object.hasOwn(WORKERS, id)),
    chain: { receipts: rec.receipts as number, pages: rec.pages as number, contract: b?.address ?? null, since: b?.since ?? null },
  };
}
