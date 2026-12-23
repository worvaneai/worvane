import type { StepNote } from '../worker/worker';
import type { Seen, Watch } from '../worker/monitor';
import { q, tx, type Row } from './db';
import { engine } from './engine';
import { Say, newId } from './http';
import { WORKERS, charge, refund, type WorkerId } from './money';

const DAY = 86_400_000;
export const EVERY = [120, 360, 1440] as const;
/** A page that needs the browser costs more to read, so it is read at most four times a day. */
const BROWSER_MIN = 360;
const iso = (ms: number) => new Date(ms).toISOString();
const titleOf = (ask: string) => {
  const s = ask.replace(/\s+/g, ' ').trim();
  return s.length <= 64 ? s : s.slice(0, 64).replace(/\s\S*$/, '') + '...';
};

/** All tasks together may not use more than this in AI and computers per day. */
async function underDailyCap() {
  const cap = Number(process.env.DAILY_CAP_USD ?? 5);
  const [r] = await q(`select (select coalesce(sum(cost_usd), 0) + count(*) filter (where status = 'working') * 0.03 from runs where created_at > now() - interval '1 day')::float8 + (select coalesce(sum(cost_usd), 0) from checks where at > now() - interval '1 day')::float8 as n`);
  if (r.n >= cap) throw new Say('All workers are busy right now. Please try again later.', 503);
}
async function notTooMany(userId: string) {
  const [r] = await q(`select count(*)::int as n from runs r join tasks t on t.id = r.task_id where t.user_id = $1 and r.status = 'working'`, [userId]);
  if (r.n >= 3) throw new Say('Three tasks are already running. Wait for one to finish.', 429);
}

/** Books the task and takes the money. "work" is what still has to happen after the answer went out. */
export async function startTask(userId: string, worker: WorkerId, ask: string): Promise<{ id: string; work: () => Promise<void> }> {
  if (worker === 'monitor') {
    if (!/\b(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(ask)) throw new Say('Add the address of the page to watch, for example shop.com/item.');
    const [w] = await q('select count(*)::int as n from watches w join tasks t on t.id = w.task_id where t.user_id = $1 and w.is_on', [userId]);
    if (w.n >= 20) throw new Say('You already have 20 pages under watch. Switch one off first.');
  }
  await notTooMany(userId);
  await underDailyCap();
  const id = newId();
  const run = newId();
  const { micros } = WORKERS[worker];
  await tx(async (t) => {
    await charge(t, userId, micros, titleOf(ask), run);
    await t(`insert into tasks (id, user_id, worker, title, status) values ($1, $2, $3, $4, 'working')`, [id, userId, worker, titleOf(ask)]);
    await t(`insert into runs (id, task_id, ask, status, price) values ($1, $2, $3, 'working', $4)`, [run, id, ask, micros]);
  });
  return { id, work: () => (worker === 'monitor' ? setUpWatch(userId, id, run, ask) : research(userId, id, run, ask)) };
}

/** Another message in a finished Researcher task. It is a new run with its own price. */
export async function replyTask(userId: string, id: string, ask: string) {
  const [task] = await q('select id, worker, status, title from tasks where id = $1 and user_id = $2', [id, userId]);
  if (!task) throw new Say('That task is gone.', 404);
  if (task.worker !== 'researcher') throw new Say('Start a new watch to follow something else.');
  if (task.status === 'working') throw new Say('Wait until this answer is finished.');
  await notTooMany(userId);
  await underDailyCap();
  const run = newId();
  const { micros } = WORKERS.researcher;
  await tx(async (t) => {
    await charge(t, userId, micros, titleOf(ask), run);
    const [free] = await t(`update tasks set status = 'working', updated_at = now() where id = $1 and status <> 'working' returning id`, [id]);
    if (!free) throw new Say('Wait until this answer is finished.');
    await t(`insert into runs (id, task_id, ask, status, price) values ($1, $2, $3, 'working', $4)`, [run, id, ask, micros]);
  });
  return () => research(userId, id, run, ask);
}

/** Closes a run once. A run that failed is paid back in full. */
async function finish(userId: string, taskId: string, runId: string, r: { answer: string; error?: string; usd: number }, status?: string) {
  await tx(async (t) => {
    const ok = !!r.answer && !r.error;
    const [run] = await t(`update runs set status = $2, answer = $3, error = $4, cost_usd = cost_usd + $5, done_at = now() where id = $1 and status = 'working' returning price::float8 as price, ask`, [runId, ok ? 'done' : 'failed', r.answer, r.error ?? null, r.usd]);
    if (!run) return;
    if (!ok) await refund(t, userId, run.price, titleOf(run.ask), runId);
    // A failed reply does not undo the answers before it.
    await t(`update tasks set status = case when $2 = 'failed' and exists (select 1 from runs where task_id = $1 and status = 'done') then 'done' else $2 end, unread = true, updated_at = now() where id = $1`, [taskId, ok ? (status ?? 'done') : 'failed']);
  });
}

async function research(userId: string, taskId: string, runId: string, ask: string) {
  const steps: StepNote[] = [];
  // One write at a time, always with the newest list.
  let saving: Promise<unknown> = Promise.resolve();
  let waiting = false;
  const save = () => {
    if (waiting) return;
    waiting = true;
    saving = saving.then(() => {
      waiting = false;
      return q(`update runs set steps = $2::jsonb where id = $1 and status = 'working'`, [runId, JSON.stringify(steps)]);
    }).catch((e) => console.error('STEP', String(e).slice(0, 200)));
  };
  try {
    const mem = await q('select line from memory where user_id = $1 order by at limit 30', [userId]);
    const past = await q(`select ask, answer from runs where task_id = $1 and id <> $2 and status = 'done' order by created_at desc limit 3`, [taskId, runId]);
    const full = [
      mem.length ? 'About the user:\n' + mem.map((m) => `- ${m.line}`).join('\n') : '',
      past.length ? 'Earlier in this chat:\n' + past.reverse().map((p) => `User: ${p.ask}\nYou: ${p.answer.slice(0, 3000)}`).join('\n\n') : '',
      mem.length || past.length ? `The request now:\n${ask}` : ask,
    ].filter(Boolean).join('\n\n');
    const r = await engine().research({
      ask: full,
      onStep(s) {
        steps[s.n] = { ...s, text: s.text.slice(0, 300) };
        save();
      },
      onFrame: async (n, url, jpg) => void (await q('insert into frames (run_id, n, url, jpg) values ($1, $2, $3, $4) on conflict do nothing', [runId, n, url, jpg])),
    });
    await saving;
    if (r.error) console.error('RUN', runId, r.error);
    await finish(userId, taskId, runId, { answer: r.answer, error: r.error ? 'The worker could not finish this one. Your money is back on your balance.' : undefined, usd: r.usd });
  } catch (e) {
    console.error('RUN', runId, e);
    await saving;
    await finish(userId, taskId, runId, { answer: '', error: 'The worker could not start. Your money is back on your balance.', usd: 0 });
  }
}

async function setUpWatch(userId: string, taskId: string, runId: string, ask: string) {
  let usd = 0;
  const fail = (error: string) => finish(userId, taskId, runId, { answer: '', error, usd });
  try {
    const p = await engine().plan(ask);
    usd += p.aiUsd;
    const w = p.watch;
    if (w.url && !/^https?:\/\//i.test(w.url)) w.url = 'https://' + w.url;
    if (!w.url) return await fail('I need the full address of the page to watch. Your money is back on your balance.');
    if ((w.rule === 'below' || w.rule === 'above') && w.number === null) w.rule = 'changes';
    const r = await engine().look(w);
    usd += r.usd;
    if (!r.seen) return await fail(`${r.message} Your money is back on your balance.`);
    const every = r.read === 'browser' ? BROWSER_MIN : EVERY[0];
    await tx(async (t) => {
      await t('insert into watches (task_id, watch, seen, every_min, next_at, paid_until) values ($1, $2::jsonb, $3::jsonb, $4, $5, $6)', [taskId, JSON.stringify(w), JSON.stringify(r.seen), every, iso(Date.now() + every * 60_000), iso(Date.now() + DAY)]);
      await t('insert into checks (task_id, status, message, alert) values ($1, $2, $3, $4)', [taskId, r.status, r.message, r.alert]);
    });
    await finish(userId, taskId, runId, { answer: r.message, usd }, 'watching');
  } catch (e) {
    console.error('WATCH', taskId, e);
    await fail('I could not set this watch up. Your money is back on your balance.');
  }
}

/** One look at a watched page. The row was claimed by tick(), so nobody else is looking. */
async function look(w: Row) {
  const stop = async (message: string) => {
    await q('update watches set is_on = false, locked_until = null where task_id = $1', [w.task_id]);
    await q(`update tasks set status = 'paused', unread = true, updated_at = now() where id = $1`, [w.task_id]);
    await q(`insert into checks (task_id, status, message, alert) values ($1, 'paused', $2, true)`, [w.task_id, message]);
  };
  if (new Date(w.paid_until).getTime() <= Date.now()) {
    const until = iso(Date.now() + DAY);
    try {
      await tx(async (t) => {
        await charge(t, w.user_id, WORKERS.monitor.micros, w.title, `watch:${w.task_id}:${until}`);
        await t('update watches set paid_until = $2 where task_id = $1', [w.task_id, until]);
      });
    } catch (e) {
      if (e instanceof Say) return stop('This watch is off because your balance ran out.');
      throw e;
    }
  }
  const r = await engine().look(w.watch as Watch, (w.seen ?? undefined) as Seen | undefined).catch((e) => ({ status: 'failed' as const, alert: false, message: String(e?.message ?? e).slice(0, 200), seen: undefined, read: 'none' as const, usd: 0 }));
  const bad = r.status === 'failed' || r.status === 'unclear';
  const every = r.read === 'browser' ? Math.max(w.every_min, BROWSER_MIN) : w.every_min;
  await tx(async (t) => {
    await t('update watches set seen = coalesce($2::jsonb, seen), every_min = $3, next_at = $4, locked_until = null, fails = $5 where task_id = $1', [w.task_id, r.seen ? JSON.stringify(r.seen) : null, every, iso(Date.now() + every * 60_000), bad ? w.fails + 1 : 0]);
    await t('insert into checks (task_id, status, message, alert, cost_usd) values ($1, $2, $3, $4, $5)', [w.task_id, r.status, r.message, r.alert, r.usd]);
    if (r.alert) await t('update tasks set unread = true, updated_at = now() where id = $1', [w.task_id]);
  });
  if (bad && w.fails + 1 >= 5) await stop('This watch is off because the page could not be read five times in a row.');
}

/** Runs every minute: looks at pages that are due and closes tasks whose server went away. */
export async function tick(most = 12) {
  const due = await q(
    `update watches w set locked_until = now() + interval '5 minutes' from tasks t
     where t.id = w.task_id and w.task_id in (select task_id from watches where is_on and next_at <= now() and (locked_until is null or locked_until < now()) order by next_at limit $1 for update skip locked)
     returning w.*, t.user_id, t.title`,
    [most],
  );
  await Promise.all(due.map((w) => look(w).catch((e) => console.error('LOOK', w.task_id, e))));
  const lost = await q(`select r.id, r.task_id, t.user_id from runs r join tasks t on t.id = r.task_id where r.status = 'working' and r.created_at < now() - interval '7 minutes' limit 20`);
  for (const r of lost) await finish(r.user_id, r.task_id, r.id, { answer: '', error: 'The worker stopped before it was done. Your money is back on your balance.', usd: 0 });
  await q(`delete from proofs where expires_at < now()`);
  await q(`delete from sessions where expires_at < now()`);
  await q(`delete from limits where until < now()`);
  await q(`delete from frames where at < now() - interval '30 days'`);
  return { looked: due.length, closed: lost.length };
}

export async function setWatch(userId: string, id: string, o: { on?: boolean; every?: number }) {
  const [w] = await q('select w.is_on from watches w join tasks t on t.id = w.task_id where w.task_id = $1 and t.user_id = $2', [id, userId]);
  if (!w) throw new Say('That watch is gone.', 404);
  if (o.every !== undefined) {
    if (!EVERY.includes(o.every as never)) throw new Say('Choose every 2 hours, every 6 hours or every day.');
    await q(`update watches set every_min = $2, next_at = now() + $2 * interval '1 minute' where task_id = $1`, [id, o.every]);
  }
  if (o.on !== undefined && o.on !== w.is_on) {
    await q(`update watches set is_on = $2, fails = 0, locked_until = null, next_at = case when $2 then now() else next_at end where task_id = $1`, [id, o.on]);
    await q('update tasks set status = $2, updated_at = now() where id = $1', [id, o.on ? 'watching' : 'paused']);
  }
}

/** Everything the dashboard shows. */
export async function overview(userId: string) {
  const [[money], tasks, watches, ledger, memory, week] = await Promise.all([
    q('select coalesce(sum(micros), 0)::float8 as n from ledger where user_id = $1', [userId]),
    q(`select t.id, t.worker, t.title, t.status, t.unread, t.updated_at, coalesce(-(select sum(l.micros) from ledger l where l.user_id = t.user_id and (l.ref in (select r.id from runs r where r.task_id = t.id) or l.ref in (select 'back:' || r.id from runs r where r.task_id = t.id) or l.ref like 'watch:' || t.id || ':%')), 0)::float8 as spent,
         case when t.unread then (select c.message from checks c where c.task_id = t.id and c.alert order by c.id desc limit 1) end as alert
       from tasks t where t.user_id = $1 order by t.updated_at desc limit 60`, [userId]),
    q('select w.task_id as id, t.title, w.watch, w.every_min, w.is_on, w.next_at, w.seen from watches w join tasks t on t.id = w.task_id where t.user_id = $1 order by w.is_on desc, w.next_at limit 60', [userId]),
    q('select id::int as id, micros::float8 as micros, label, at from ledger where user_id = $1 order by id desc limit 30', [userId]),
    q('select id, line from memory where user_id = $1 order by at', [userId]),
    q(`select at, micros::float8 as micros from ledger where user_id = $1 and at > now() - interval '7 days' and (micros < 0 or ref like 'back:%')`, [userId]),
  ]);
  return { balance: money.n, tasks, watches: watches.map((w) => ({ id: w.id, title: w.title, url: w.watch.url, what: w.watch.what, every: w.every_min, on: w.is_on, next: w.next_at, value: w.seen?.value })), ledger, memory, week };
}

export async function taskView(userId: string, id: string) {
  const [task] = await q('select id, worker, title, status, unread, created_at from tasks where id = $1 and user_id = $2', [id, userId]);
  if (!task) throw new Say('That task is gone.', 404);
  if (task.unread) await q('update tasks set unread = false where id = $1', [id]);
  const [runs, frames, watch, checks] = await Promise.all([
    q('select id, ask, status, steps, answer, error, price::float8 as price, created_at, done_at from runs where task_id = $1 order by created_at', [id]),
    q('select f.run_id as run, f.n, f.url from frames f join runs r on r.id = f.run_id where r.task_id = $1 order by f.at', [id]),
    q('select watch, seen, every_min, is_on, next_at from watches where task_id = $1', [id]),
    q('select id::int as id, at, status, message, alert from checks where task_id = $1 order by id desc limit 40', [id]),
  ]);
  return { ...task, runs, frames, checks, watch: watch[0] ? { ...watch[0].watch, value: watch[0].seen?.value, every: watch[0].every_min, on: watch[0].is_on, next: watch[0].next_at } : null };
}
