import { alarm } from '../core/alarm';
import { randomBytes } from 'node:crypto';
import type { Action, Computer } from '../../worker/computer';
import { q, tx, type Row } from '../core/db';
import { paidOnce } from '../accounts/free';
import { real, type Host } from './host';
import { Say } from '../core/http';
import { notify } from '../channels/notify';
import { CPU_HOUR, SIZES, isSize, type Size } from './machines';
import { lock, unlock } from '../core/secret';

/**
 * A computer that belongs to one user. Files, programs and sign-ins stay when it is off. It costs money only while it is on:
 * a rate for the time, and one for how hard it works, both a little above what Vercel asks.
 */
const rateOf = (size: unknown) => { const s = SIZES[isSize(size) ? size : 'small']; return { hour: s.hour, cpuHour: CPU_HOUR, cpus: s.cpus }; };
const IDLE = 30;
/** Vercel ends every session after 24 hours, so a computer that stays on is started again before that. */
const LONGEST = 23 * 3600_000;
/** If our schedule ever stops, a computer goes off by itself after this long. */
export const LEASH = 70 * 60_000;

const g = globalThis as unknown as { __worvaneHost?: Host };
const host = () => g.__worvaneHost ?? real;
const nameOf = (userId: string) => 'desk-' + userId.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Buffer.from(userId).toString('hex').slice(-8);
interface Way {
  token: string;
  desk: string;
  browser: string;
}
const deskFetch = (w: Way, path: string, o: RequestInit = {}) => fetch(w.desk + path, { ...o, headers: { 'x-token': w.token }, signal: AbortSignal.timeout(10_000) });

export async function deskView(userId: string) {
  const [c] = await q('select status, size, way, keep_on, workers, started_at, note, (select coalesce(-sum(micros), 0) from ledger where user_id = $1 and ref like \'desk:%\')::float8 as spent from desks where user_id = $1', [userId]);
  if (!c) return { status: 'none', size: 'small', rate: rateOf('small') };
  if (c.status === 'on') await q('update desks set seen_at = now() where user_id = $1', [userId]);
  return { status: c.status, size: c.size, keep: c.keep_on, workers: c.workers, since: c.started_at, note: c.note, spent: c.spent, rate: rateOf(c.size), way: c.status === 'on' ? unlock<Way>(c.way) : null };
}

/** Marks the computer as starting, in another size when one is given. The start itself takes a while and runs after the answer. */
export async function turnOn(userId: string, size?: Size) {
  if (!(await paidOnce(userId))) throw new Say('The free credit does not cover a computer. Add to your balance first.', 402, 'balance');
  const [had] = await q('select size from desks where user_id = $1', [userId]);
  const want = size ?? (isSize(had?.size) ? had.size : 'small'), rate = rateOf(want);
  const [b] = await q('select coalesce(sum(micros), 0)::float8 as n from ledger where user_id = $1', [userId]);
  if (b.n < rate.hour) throw new Say(`Have at least $${(rate.hour / 1e6).toFixed(2)} on your balance to switch it on.`, 402, 'balance');
  const [c] = await q(
    `insert into desks (user_id, status, size, changed_at) values ($1, 'starting', $2, now())
     on conflict (user_id) do update set status = 'starting', size = excluded.size, changed_at = now(), note = null where desks.status = 'off' or (desks.status in ('starting', 'stopping') and desks.changed_at < now() - interval '10 minutes') returning user_id`,
    [userId, want],
  );
  if (!c) return;
  return () => boot(userId, rate.cpus);
}
async function boot(userId: string, cpus: number) {
  const token = randomBytes(24).toString('base64url');
  try {
    const at = await host().start(nameOf(userId), token, LEASH, cpus);
    const [ok] = await q(
      `update desks set status = 'on', way = $2, started_at = now(), seen_at = now(), changed_at = now(), paid_to = now(), cpu_base = $3, cpu_ms = $3, tended_at = now(), note = null where user_id = $1 and status = 'starting' returning user_id`,
      [userId, lock({ token, desk: at.desk, browser: at.browser } satisfies Way), at.cpuMs],
    );
    if (!ok) await host().stop(nameOf(userId)); // Deleted or given up on meanwhile.
  } catch (e) {
    alarm('DESK', userId, e);
    // It may be running all the same, and nobody would be paying for it.
    await host().stop(nameOf(userId)).catch((x) => alarm('DESK', userId, x));
    await q(`update desks set status = 'off', changed_at = now(), note = 'It did not start. You paid nothing. Please try again.' where user_id = $1 and status = 'starting'`, [userId]);
  }
}

/** Takes the money for the time and work since the last bill. False when the balance ran out. */
async function bill(c: Row, cpuMs?: number) {
  const now = Date.now();
  const time = Math.max(0, now - new Date(c.paid_to).getTime());
  const used = cpuMs === undefined ? 0 : Math.max(0, cpuMs - Number(c.cpu_ms));
  // Never more than its processors can do in that time, whatever is reported, with some room for a late report.
  const rate = rateOf(c.size), work = Math.min(used, rate.cpus * (time + 24 * 3600_000));
  const micros = Math.round((time / 3.6e6) * rate.hour + (work / 3.6e6) * rate.cpuHour);
  // One line a day in the list, not one every few minutes.
  const ref = `desk:${c.user_id}:${new Date(now).toISOString().slice(0, 10)}`;
  return tx(async (t) => {
    // The database knows millionths of a second and JavaScript only thousandths, so "the same moment" is not an exact match.
    const [mine] = await t(`update desks set paid_to = $2, cpu_ms = greatest(cpu_ms, $3) where user_id = $1 and paid_to between $4::timestamptz - interval '2 milliseconds' and $4::timestamptz + interval '2 milliseconds' returning user_id`, [c.user_id, new Date(now).toISOString(), cpuMs ?? 0, c.paid_to]);
    if (!mine || micros < 1) return true;
    await t('select id from users where id = $1 for update', [c.user_id]);
    const [b] = await t('select coalesce(sum(micros), 0)::float8 as n from ledger where user_id = $1', [c.user_id]);
    const pay = Math.min(micros, Math.max(0, b.n));
    if (pay > 0) await t(`insert into ledger (user_id, micros, label, ref) values ($1, $2, 'Your computer', $3) on conflict (ref) do update set micros = ledger.micros + excluded.micros, at = now()`, [c.user_id, -pay, ref]);
    return b.n > micros;
  });
}

/** Saves the disk and switches off. */
export async function turnOff(userId: string, note: string | null = null) {
  const [c] = await q(`update desks set status = 'stopping', changed_at = now(), note = $2 where user_id = $1 and status = 'on' returning *`, [userId, note]);
  if (!c) return;
  try {
    // Vercel tells the exact work only now, so the last bill corrects the ones before it.
    const cpuMs = await host().stop(nameOf(userId));
    await bill(c, cpuMs);
  } catch (e) {
    alarm('DESK', userId, e);
    await bill(c);
  }
  await q(`update desks set status = 'off', way = null, busy_until = null, changed_at = now() where user_id = $1 and status = 'stopping'`, [userId]);
}
export async function setDesk(userId: string, o: { keep?: boolean; workers?: boolean }) {
  await q('update desks set keep_on = coalesce($2, keep_on), workers = coalesce($3, workers), seen_at = now() where user_id = $1', [userId, o.keep ?? null, o.workers ?? null]);
}
/** Deletes the computer with everything on it. */
export async function dropDesk(userId: string) {
  const [c] = await q('select status from desks where user_id = $1', [userId]);
  if (!c) return;
  if (c.status === 'on') await turnOff(userId);
  await host().drop(nameOf(userId));
  await q('delete from desks where user_id = $1', [userId]);
}

/** Every few minutes: bills, and switches off what nobody uses or can pay. */
export async function tendDesks() {
  const all = await q(`update desks set tended_at = now() where status = 'on' and (tended_at is null or tended_at < now() - interval '4 minutes') and user_id in (select user_id from desks where status = 'on' order by tended_at nulls first limit 40) returning *`);
  await Promise.all(all.map(async (c) => {
    try {
      const stat: any = await deskFetch(unlock<Way>(c.way), '/stat').then((r) => (r.ok ? r.json() : undefined), () => undefined);
      const rich = await bill(c, stat?.cpu === undefined ? undefined : Number(c.cpu_base) + stat.cpu);
      if (!rich) {
        await turnOff(c.user_id, 'Off, because your balance ran out. Everything on it is saved.');
        return void (await notify(c.user_id, 'Your computer is off because your balance ran out. Everything on it is saved.'));
      }
      const busy = c.busy_until && new Date(c.busy_until).getTime() > Date.now();
      if (!c.keep_on && !busy && Date.now() - new Date(c.seen_at).getTime() > IDLE * 60_000) return void (await turnOff(c.user_id, `Off after ${IDLE} minutes without you. Everything on it is saved.`));
      if (Date.now() - new Date(c.started_at).getTime() > LONGEST && !busy) {
        await turnOff(c.user_id, 'Started again. This happens once a day.');
        await (await turnOn(c.user_id).catch(() => undefined))?.();
        return;
      }
      if (!(await host().extend(nameOf(c.user_id), LEASH))) await turnOff(c.user_id, 'It went off by itself. Everything on it up to then is saved.');
    } catch (e) {
      alarm('DESK', c.user_id, e);
    }
  }));
  await q(`update desks set status = 'off', way = null, note = 'It did not start. Please try again.' where status = 'starting' and changed_at < now() - interval '15 minutes'`);
}

/** Lends the user's browser, with its sign-ins, to one worker at a time. Only when the user allowed it and the computer is on. */
export async function lendBrowser(userId: string): Promise<Computer | undefined> {
  const [c] = await q(`update desks set busy_until = now() + interval '13 minutes' where user_id = $1 and status = 'on' and workers and (busy_until is null or busy_until < now()) returning way`, [userId]);
  if (!c) return;
  const w = unlock<Way>(c.way);
  const ask = (a: object, s = 60) => fetch(`${w.browser}/?t=${w.token}`, { method: 'POST', body: JSON.stringify(a), signal: AbortSignal.timeout(s * 1000) }).then((r) => r.text());
  return {
    live: { url: w.browser, token: w.token },
    async act(a: Action) {
      for (const until = Date.now() + 300_000; ; ) {
        const r = await ask(a).catch(() => 'ERROR the browser did not answer');
        if (r !== 'HOLD') return r || 'ERROR the browser did not answer';
        if (Date.now() > until) return 'ERROR the user still has the browser';
        await new Promise((x) => setTimeout(x, 1200));
      }
    },
    shot: () => ask({ do: 'shot' }, 12).then((b) => (b && !b.startsWith('ERROR') ? Buffer.from(b, 'base64') : undefined)),
    state: () => ask({ do: 'state' }, 10).then((s) => JSON.parse(s)),
    async close() {
      await q('update desks set busy_until = null where user_id = $1', [userId]);
      return { cpuMs: 0, ms: 0 }; // The user already pays for this computer by the hour.
    },
  };
}
