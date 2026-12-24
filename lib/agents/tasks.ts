import { alarm } from '../core/alarm';
import type { StepNote } from '../../worker/worker';
import type { Seen, Watch } from '../../worker/monitor';
import { appOpen, appTools, doAction } from '../channels/apps';
import { asAssets } from './assets';
import { chainTools } from '../onchain/chains';
import { tokenFacts } from '../onchain/facts';
import { placeIn, wantsGuard } from '../onchain/guard';
import { q, tx, type Q, type Row } from '../core/db';
import { lendBrowser, tendDesks } from '../computers/desk';
import { build } from './builder';
import { fileName, learn, lookAt, planWatch, split, work } from './engine';
import { PICTURE } from './files';
import { filesOf, publicUrl, refresh, saveSite, siteOf, siteView } from '../publish/sites';
import { shoot } from './studio';
import { Say, newId } from '../core/http';
import { ensureImage } from '../computers/image';
import { flow } from '../money/flow';
import { QUICK_MIN, findCoin, findToken, linkOf, lookQuick, short, tokensOpen, type Quick, type QuickSeen } from '../onchain/onchain';
import { charge, closeTrial, refund, trialView } from '../money/money';
import { mustRate, settleTokens, spendTokens, tendTokens, tokensOf, whole } from '../money/token';
import { pulse } from './stats';
import { checkOrders } from '../money/pay';
import { tendDiscord } from '../channels/discord';
import { notify, tendTelegram } from '../channels/notify';
import { receiptsOf, tend } from '../onchain/receipts';
import { ROLES, ownRole } from './roles';
import { token } from '../onchain/burn';
import { hiredRole, offerBySlug, tendOffers } from './offers';
import { shareOf } from '../publish/share';
import { tendAsks } from './asks';
import { performTeam } from './team';
import { BIG_MICROS, CHANGE_MICROS, OWN_MICROS, SHOT, WORKERS, TEAM, canBeBig, canRepeat, nextRun, readShot, shotMicros, teamMicros, type Member, type Shot, type Spec, type TeamPart, BEST_MICROS, canBeBest, isLater } from './workers';

const DAY = 86_400_000;
const FAILS_DAY = 15;
/** What one account's failed tasks may cost us in a day, in dollars. */
const LOST_DAY = 1.5;
/** What Studio made for one account, in bytes. */
const STUDIO_SPACE = 300_000_000;
export const EVERY = [120, 360, 1440] as const;
/** Coins and wallets are read without a model, so more often. */
export const QUICK_EVERY = [5, 10, 60, 1440] as const;
/** A page that needs the browser costs more to read, so it is read at most four times a day. */
const BROWSER_MIN = 360;
const iso = (ms: number) => new Date(ms).toISOString();
const titleOf = (ask: string) => {
  const s = ask.replace(/\s+/g, ' ').trim();
  return s.length <= 64 ? s : s.slice(0, 64).replace(/\s\S*$/, '') + '...';
};

/** The most that AI and computers may cost in a day. The owner can change it without a new deployment. */
export async function dailyCap() {
  const [r] = await q(`select value from settings where key = 'cap'`);
  return Number(r?.value ?? process.env.DAILY_CAP_USD ?? 20);
}
/** All tasks together may not use more than this in AI and computers per day. */
async function underDailyCap(price: number) {
  // The clock looks at the AI credit every minute. Without enough of it a task would only fail, so it is not taken.
  const [c] = await q(`select value from settings where key = 'credit'`), credit = c && (JSON.parse(c.value) as { left: number; at: number });
  if (credit && Date.now() - credit.at < 10 * 60_000 && credit.left < Math.max(0.15, price / 2e6)) throw new Say('New tasks are paused for a while. Nothing was charged. Please try again later.', 503);
  const cap = await dailyCap();
  const [r] = await q(`select (select coalesce(sum(cost_usd), 0) + coalesce(sum(case when status <> 'working' then 0 else greatest(0, price / 2e6 - cost_usd) end), 0) from runs where created_at > now() - interval '1 day')::float8 + (select coalesce(sum(cost_usd), 0) from checks where at > now() - interval '1 day')::float8 + (select coalesce(sum(cost), 0) from hires where at > now() - interval '1 day')::float8 as n`);
  if (r.n + (price > 100_000 ? price / 2e6 : 0) >= cap) {
    void alarm('CAP', `The daily limit of $${cap} is used up, so new tasks are refused. Raise it on your owner page if this is real use.`);
    throw new Say('All workers are busy right now. Please try again later.', 503);
  }
  if (r.n >= cap * 0.8) void alarm('CAP', `Most of the daily limit of $${cap} is used. Above it, new tasks are refused until tomorrow. You can raise it on your owner page.`);
}
async function notTooMany(userId: string) {
  const [r] = await q(`select count(*) filter (where r.status = 'working')::int as n, count(*) filter (where r.status = 'failed')::int as bad, coalesce(sum(r.cost_usd) filter (where r.status = 'failed' or r.opts ? 'back'), 0)::float8 as lost from runs r join tasks t on t.id = r.task_id where t.user_id = $1 and (r.status = 'working' or r.created_at > now() - interval '1 day')`, [userId]);
  if (r.n >= 3) throw new Say('Three tasks are already running. Wait for one to finish.', 429);
  // A failed task is paid back, but it still cost something, so it cannot be repeated without end.
  if (r.bad >= FAILS_DAY || r.lost >= LOST_DAY) throw new Say('Many of your tasks did not work today, so new ones wait until tomorrow. Write to us on the Help page and we will look into it.', 429);
}

type RoleSet = { about: string; web?: boolean; check?: boolean; desk?: boolean; documents?: boolean; chain?: boolean; apps: string[] };
/** A worker by its id: one of ours, "my:" and the id of one the user made, or "pub:" and the address of one that somebody put up for everybody. */
export async function workerOf(userId: string, id: string): Promise<{ name: string; micros: number; role?: RoleSet; /** Made by somebody else. */ foreign?: boolean }> {
  if (id === 'team') return { name: 'The team', micros: 0, role: { about: '', apps: [] } };
  if (Object.hasOwn(WORKERS, id)) return { ...WORKERS[id as keyof typeof WORKERS], role: ROLES[id as keyof typeof ROLES] };
  if (id.startsWith('pub:')) {
    const o = await offerBySlug(id.slice(4));
    if (!o) throw new Say('That worker is not up any more. Pick another one.');
    return { name: o.name, micros: OWN_MICROS, role: hiredRole(o), foreign: true };
  }
  const [w] = id.startsWith('my:') ? await q('select name, about, uses from workers where id = $1 and user_id = $2', [id.slice(3), userId]) : [];
  if (!w) throw new Say('That worker is gone. Pick another one.');
  return { name: w.name, micros: OWN_MICROS, role: ownRole(w.name, w.about, w.uses) };
}

/** Hands uploaded files to a task. Only the user's own files that no task has yet. */
async function attach(t: Q, userId: string, taskId: string, runId: string, ids: string[], worker: string) {
  if (!ids.length) return;
  const r = await t('update files set task_id = $3, run_id = $4 where user_id = $1 and id = any($2::text[]) and task_id is null returning id, name', [userId, ids, taskId, runId]);
  if (r.length !== ids.length) throw new Say('A file is gone. Add it again.');
  const picture = r.some((f) => PICTURE.test(f.name));
  if (picture && !['builder', 'studio', 'team'].includes(worker)) throw new Say('Only Builder and Studio work with pictures. Take the picture out, or pick one of them.');
  if (worker === 'studio' && !r.every((f) => PICTURE.test(f.name))) throw new Say('Studio works from pictures only. Take the other file out.');
}
export interface Extra {
  files?: string[];
  spec?: Spec;
  tz?: string;
  /** Split into parts, up to half an hour. */
  big?: boolean;
  /** By the strongest model, at its own price. */
  best?: boolean;
  /** What Studio should make. */
  shot?: Shot;
  /** The plan of a team, as the user agreed to it. */
  team?: { title: string; parts: TeamPart[] };
  /** Where the task came from. Discord answers under the command itself, so nothing else is sent there. */
  via?: 'web' | 'telegram' | 'discord' | 'agent' | 'desk';
  /** Paid with $WORVANE instead of dollars. */
  coin?: boolean;
  /** Whose tokens pay for it, when that is somebody else. */
  payer?: string;
  /** Called when the worker needs the user for one step. */
  onHelp?: (reason: string, task: string) => Promise<void>;
}

/** Nobody pays for a worker that cannot do its work yet. Who has connected an app already can go on. */
async function notLater(userId: string, worker: string, name: string) {
  if (isLater(worker) && !(await q('select 1 from apps where user_id = $1 and is_on limit 1', [userId])).length) throw new Say(`${name} opens later, once it can be connected to your apps. You paid nothing.`);
}
/** Books the task and takes the money. "work" is what still has to happen after the answer went out. */
export async function startTask(userId: string, worker: string, ask: string, x: Extra = {}): Promise<{ id: string; work: () => Promise<void> }> {
  const w = await workerOf(userId, worker);
  await notLater(userId, worker, w.name);
  if (worker === 'monitor') {
    if (!findCoin(ask) && !/\b(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/i.test(ask)) throw new Say('Say what to watch: the address of a page such as shop.com/item, a coin such as ETH, or a wallet address.');
    const [n] = await q('select count(*)::int as n from watches w join tasks t on t.id = w.task_id where t.user_id = $1 and w.is_on', [userId]);
    if (n.n >= 20) throw new Say('You already have 20 watches. Switch one off first.');
  }
  const big = !!x.big;
  if (big && !canBeBig(worker)) throw new Say('That worker cannot take a big task.');
  if (big && x.spec) throw new Say('A big task cannot repeat. Choose one of the two.');
  if (x.spec && !canRepeat(worker) && worker !== 'monitor') throw new Say(`${w.name} cannot work on a schedule.`);
  const best = !!x.best;
  if (best && !canBeBest(worker)) throw new Say('That worker always uses the same model.');
  if (best && big) throw new Say('Choose one of the two: a big task, or the best model.');
  const shot = worker === 'studio' ? readShot(x.shot ?? SHOT) : undefined;
  const team = worker === 'team' ? x.team : undefined;
  if (worker === 'team' && !team?.parts.length) throw new Say('This plan is empty. Ask for a new one.');
  if (team && x.spec) throw new Say('A team cannot repeat.');
  const price = team ? teamMicros(team.parts) : big ? BIG_MICROS : best ? BEST_MICROS : shot ? shotMicros(shot) : w.micros;
  if (shot || team?.parts.some((p) => p.who === 'studio')) await room(userId);
  const payer = x.payer ?? (x.coin ? userId : undefined);
  if (payer && (worker === 'monitor' || x.spec)) throw new Say('Work that repeats is paid from your balance in dollars.');
  await notTooMany(userId);
  await underDailyCap(price);
  const rate = payer ? await mustRate(price) : undefined;
  const id = newId();
  const run = newId();
  const title = titleOf(team?.title || ask);
  const next = x.spec && worker !== 'monitor' ? nextRun(x.spec, x.tz ?? 'UTC', Date.now()) : undefined;
  if (next) {
    const [n] = await q('select count(*)::int as n from plans p join tasks t on t.id = p.task_id where t.user_id = $1 and p.is_on', [userId]);
    if (n.n >= 20) throw new Say('You already have 20 scheduled tasks. Switch one off first.');
  }
  await tx(async (t) => {
    // The same order of locks as when a run ends.
    if (payer && payer !== userId) await t('select id from users where id = $1 for update', [userId]);
    if (payer) await spendTokens(t, payer, price, title, run, rate!);
    else await charge(t, userId, price, title, run, x.via === 'agent' ? undefined : id);
    await t(`insert into tasks (id, user_id, worker, title, status, via) values ($1, $2, $3, $4, 'working', $5)`, [id, userId, worker, title, x.via ?? 'web']);
    await t(`insert into runs (id, task_id, ask, status, price, job, opts, busy_until) values ($1, $2, $3, 'working', $4, $5::jsonb, $6::jsonb, now() + interval '7 minutes')`, [run, id, ask, price, team ? JSON.stringify({ team: true, parts: team.parts }) : big ? '{"parts": []}' : null, shot ? JSON.stringify({ shot }) : best ? '{"best": true}' : null]);
    await attach(t, userId, id, run, worker === 'monitor' ? [] : (x.files ?? []), worker);
    if (next) await t('insert into plans (task_id, ask, spec, tz, next_at) values ($1, $2, $3::jsonb, $4, $5)', [id, ask, JSON.stringify(x.spec), x.tz ?? 'UTC', iso(next)]);
  });
  return { id, work: async () => void (await (worker === 'monitor' ? setUpWatch(userId, id, run, ask) : team ? performTeam(userId, id, run) : big ? performBig(userId, id, run) : go(worker)(userId, id, run, x))) };
}

const go = (worker: string) => (worker === 'builder' ? performBuild : worker === 'studio' ? performStudio : perform);
async function room(userId: string) {
  const [r] = await q('select coalesce(sum(size), 0)::float8 as n from files where user_id = $1 and made', [userId]);
  if (r.n > STUDIO_SPACE) throw new Say('Your pictures and videos take up all your space. Save what you need and delete old tasks first.');
}

/** Another message in a task. It is a new run with its own price. */
export async function replyTask(userId: string, id: string, ask: string, files: string[] = [], wish?: unknown, to?: string, best = false, coin = false) {
  const [task] = await q('select id, worker, status, title from tasks where id = $1 and user_id = $2', [id, userId]);
  if (!task) throw new Say('That task is gone.', 404);
  if (task.worker === 'monitor') throw new Say('Start a new watch to follow something else.');
  if (task.status === 'working') throw new Say('Wait until this answer is finished.');
  // In a team the user says who should answer.
  const who = task.worker === 'team' ? (to as Member) : (task.worker as string);
  if (task.worker === 'team' && !TEAM.includes(who as Member)) throw new Say('Choose who should do it.');
  const w = await workerOf(userId, who);
  await notLater(userId, who, w.name);
  if (best && !canBeBest(who)) best = false;
  let price = best ? BEST_MICROS : w.micros;
  let shot: Shot | undefined;
  if (who === 'builder' && (await siteOf(id))) price = CHANGE_MICROS;
  if (who === 'studio') {
    const [last] = await q(`select opts->'shot' as shot from runs where task_id = $1 and opts ? 'shot' order by created_at desc limit 1`, [id]);
    shot = readShot(wish ?? last?.shot ?? SHOT);
    price = shotMicros(shot);
    await room(userId);
  }
  await notTooMany(userId);
  await underDailyCap(price);
  const rate = coin ? await mustRate(price) : undefined;
  const run = newId();
  await tx(async (t) => {
    if (rate) await spendTokens(t, userId, price, titleOf(ask), run, rate);
    else await charge(t, userId, price, titleOf(ask), run, id);
    const [free] = await t(`update tasks set status = 'working', updated_at = now() where id = $1 and status <> 'working' returning id`, [id]);
    if (!free) throw new Say('Wait until this answer is finished.');
    await t(`insert into runs (id, task_id, ask, status, price, opts) values ($1, $2, $3, 'working', $4, $5::jsonb)`, [run, id, ask, price, shot || best || task.worker === 'team' ? JSON.stringify({ ...(shot && { shot }), ...(best && { best }), ...(task.worker === 'team' && { who }) }) : null]);
    await attach(t, userId, id, run, files, who);
  });
  return () => go(who)(userId, id, run);
}

const BACK = 'Your money is back on your balance.';
/** Closes a run once. A run that failed is paid back in full. */
export async function finish(userId: string, taskId: string, runId: string, r: { answer: string; error?: string; usd: number; /** Micro-dollars for parts of a team that did not work out. */ back?: number }, status?: string): Promise<boolean> {
  return tx(async (t) => {
    // The same order of locks as when a task starts.
    await t('select id from users where id = $1 for update', [userId]);
    const ok = !!r.answer && !r.error;
    const [coin] = await t('select payer from token_runs where run_id = $1', [runId]);
    const error = coin ? r.error?.replace(BACK, coin.payer === userId ? 'Your tokens are back on your balance.' : 'The tokens went back to whoever paid for it.') : r.error;
    const [run] = await t(`update runs set status = $2, answer = $3, error = $4, cost_usd = cost_usd + $5, live = null, done_at = now() where id = $1 and status = 'working' returning price::float8 as price, ask, cost_usd::float8 as cost, extract(epoch from now() - created_at)::int as s, (select worker from tasks where id = task_id) as worker`, [runId, ok ? 'done' : 'failed', r.answer, error ?? null, r.usd]);
    if (!run) return false;
    // What the work really cost, next to what the user paid.
    console.log('RUN', JSON.stringify({ worker: /^(my|pub):/.test(run.worker) ? 'own' : run.worker, ok, paid: run.price / 1e6, cost: Number(run.cost.toFixed(4)), s: run.s }));
    await pulse(t, { worker: run.worker, ok, secs: run.s, paid: run.price, back: ok ? (r.back ?? 0) : run.price });
    const tokens = await settleTokens(t, runId, ok ? (r.back ?? 0) / run.price : 1, titleOf(run.ask));
    if (!ok) {
      if (!tokens) await refund(t, userId, run.price, titleOf(run.ask), runId);
      // Nothing that a failed run prepared may still be sent.
      await t(`update approvals set status = 'rejected', result = 'The task did not finish.', done_at = now() where run_id = $1 and status = 'waiting'`, [runId]);
    } else if (r.back && !tokens) await refund(t, userId, r.back, titleOf(run.ask), runId);
    // Whoever made it does not count.
    if (ok && run.worker.startsWith('pub:')) await t('update offers set hired = hired + 1 where slug = $1 and user_id <> $2', [run.worker.slice(4), userId]);
    await settle(t, taskId, ok ? status : 'failed');
    await closeTrial(t, userId, taskId, ok);
    return true;
  });
}
/** Works out what a task shows after something in it ended. A failed reply does not undo the answers before it. */
const settle = (t: Q, taskId: string, status?: string) =>
  t(`update tasks set unread = true, updated_at = now(), status = case
       when exists (select 1 from approvals where task_id = $1 and status = 'waiting') then 'waiting'
       when $2::text = 'failed' and not exists (select 1 from runs where task_id = $1 and status = 'done') then 'failed'
       when $2::text is not null and $2::text <> 'failed' then $2::text else 'done' end
     where id = $1`, [taskId, status ?? null]);

/** Keeps the list of steps in the database, one write at a time and always the newest. */
export function stepsOf(runId: string, start: Note[] = []) {
  const steps = start;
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
  return { steps, save, rest: () => saving };
}
/** A step, and for a big task the part it belongs to. */
export type Note = StepNote & { part?: number };

/** Everything a worker is told and given before it starts. */
export async function brief(userId: string, taskId: string, runId: string, worker: string) {
  const w = await workerOf(userId, worker);
  const role: RoleSet = w.role ?? { about: '', apps: [] };
  const [mem, past, files, [me], [from]] = await Promise.all([
    q('select line from memory where user_id = $1 order by at limit 40', [userId]),
    q(`select ask, answer || coalesce((select string_agg(E'\n\n## ' || (p->>'title') || E'\n' || left(p->>'note', 1500), '') from jsonb_array_elements(case when job->>'team' = 'true' then job->'parts' end) p where p->>'note' <> ''), '') as answer, job->>'team' as team from runs where task_id = $1 and id <> $2 and status = 'done' order by created_at desc limit 3`, [taskId, runId]),
    q('select id, name, data, made, run_id as run from files where task_id = $1 order by made, at desc limit 12', [taskId]),
    q('select name, tz from users where id = $1', [userId]),
    q('select via from tasks where id = $1', [taskId]),
  ]);
  let asked = 0;
  const apps = await appTools(userId, role.apps, async (app, action, args, summary) => {
    if (++asked > 10) throw new Error('Too many approvals in one task.');
    // A part that starts again after a crash does not ask twice.
    const [had] = await q('select 1 from approvals where run_id = $1 and app = $2 and action = $3 and args = $4::jsonb', [runId, app, action, JSON.stringify(args)]);
    if (!had) await q('insert into approvals (id, user_id, task_id, run_id, app, action, args, summary) values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)', [newId(), userId, taskId, runId, app, action, JSON.stringify(args), summary.slice(0, 300)]);
    return 'The user has been asked. It happens only if they approve. Do not ask for the same thing again.';
  });
  // Somebody else wrote the instructions of a foreign worker, so it does not learn who it works for. What comes from the open desk may be read by everybody.
  const strange = !!w.foreign || from?.via === 'desk', told = strange ? [] : mem;
  const now = new Intl.DateTimeFormat('en-US', { timeZone: me.tz, dateStyle: 'full', timeStyle: 'short' }).format(new Date());
  const about = [me.name && !strange ? `Name: ${me.name}` : 'Name: not given. Where one is needed, leave a blank for it.', `Local time: ${now} (${me.tz})`, ...told.map((m) => m.line)];
  if (role.apps.length) about.push(apps.names.length ? `Connected apps: ${apps.names.join(', ')}` : 'No apps are connected yet.');
  if (role.apps.includes('gmail') && !apps.names.includes('Gmail') && !(await appOpen('gmail', userId))) about.push('Email cannot be connected to Worvane yet. If the task needs it, say so and do not send the user to the Apps page for it.');
  const facts = [
    'About the user:\n' + about.map((l) => `- ${l}`).join('\n'),
    files.length ? 'Files: ' + files.map((f) => f.name).join(', ') : '',
    past.length ? 'Earlier in this chat:\n' + past.reverse().map((p) => `User: ${p.ask}\nYou: ${p.answer.slice(0, p.team ? 9000 : 3000)}`).join('\n\n') : '',
  ].filter(Boolean).join('\n\n');
  // Anything that others may have written to, or that is nobody else's business.
  const sealed = !!w.foreign || !!apps.names.length || !!files.length || (!!role.apps.length && !!past.length);
  return { w, role, mem, facts, sealed, said: [...told.map((m) => m.line as string), ...past.map((p) => p.ask as string)], tools: role.chain ? { ...apps.tools, ...chainTools() } : apps.tools, files: files.map((f) => ({ id: f.id as string, made: f.made as boolean, run: f.run as string, name: f.name as string, data: Buffer.from(f.data) })) };
}
/** Files and pictures of a run on their way to the database. */
const keep = (userId: string, taskId: string, runId: string, names = new Set<string>(), shift = 0, most = 4_000_000) => ({
  onFrame: async (n: number, url: string, jpg: Buffer) => void (await q('insert into frames (run_id, n, url, jpg) values ($1, $2, $3, $4) on conflict do nothing', [runId, n + shift, url, jpg])),
  async onFile(name: string, data: Buffer) {
    name = fileName(name);
    if (names.has(name) || data.length > most) return;
    names.add(name);
    await q('insert into files (id, user_id, task_id, run_id, name, size, data, made) values ($1, $2, $3, $4, $5, $6, $7, true)', [newId(), userId, taskId, runId, name, data.length, data]);
  },
  onLive: async (l: unknown) => void (await q(`update runs set live = $2::jsonb where id = $1 and status = 'working'`, [runId, l && JSON.stringify(l)])),
});
/** Remembers what the user said about themself. */
export const remember = (userId: string, runId: string, ask: string, mem: Row[]) =>
  learn(ask, mem.map((m) => m.line)).then(async (l) => {
    if (mem.length < 40) for (const line of l.lines) if (!mem.some((m) => m.line.toLowerCase() === line.toLowerCase())) await q('insert into memory (id, user_id, line) values ($1, $2, $3)', [newId(), userId, line]);
    await q('update runs set cost_usd = cost_usd + $2 where id = $1', [runId, l.usd]);
  }).catch((e) => console.error('LEARN', String(e).slice(0, 200)));

async function perform(userId: string, taskId: string, runId: string, x: Extra = {}) {
  const skip = x.via === 'discord' ? x.via : undefined, quiet = x.via === 'agent' || x.via === 'desk';
  const { steps, save, rest } = stepsOf(runId);
  const [task] = await q(`select coalesce(r.opts->>'who', t.worker) as worker, t.title, case when t.via = 'desk' then 'web' else t.via end as via, r.ask, coalesce((r.opts->>'best')::boolean, false) as best, exists (select 1 from plans where task_id = t.id) as planned from tasks t join runs r on r.task_id = t.id where t.id = $1 and r.id = $2`, [taskId, runId]);
  if (!task) return;
  const ask: string = task.ask;
  try {
    const { w, role, mem, facts, tools, files, said, sealed } = await brief(userId, taskId, runId, task.worker);
    const r = await work({
      role: { about: role.about, web: role.web, check: role.check, tools },
      desk: role.desk,
      lend: role.web && !quiet ? () => lendBrowser(userId) : undefined,
      // A program cannot take the mouse, and whoever asked at the open desk is not there.
      alone: quiet,
      documents: role.documents,
      ask: `${facts}\n\nThe request now:\n${ask}`,
      said: [ask, ...said], sealed,
      files,
      best: task.best,
      maxUsd: task.best ? (BEST_MICROS / 1e6) * 0.75 : (w.micros / 1e6) * 0.85,
      onStep(s) {
        steps[s.n] = { ...s, text: s.text.slice(0, 300) };
        save();
      },
      ...keep(userId, taskId, runId),
      onHelp: async (reason) => {
        if (x.onHelp) return x.onHelp(reason, taskId);
        // Someone who started it on the website sees it there.
        if (task.via !== 'web' || task.planned) await notify(userId, `${task.title}\n\n${w.name} needs you for one step. ${reason} You have four minutes.`, { task: taskId, only: task.planned ? undefined : task.via });
      },
    });
    await rest();
    if (r.error) alarm('RUN', runId, r.error);
    const ok = !r.error;
    if (!(await finish(userId, taskId, runId, { answer: r.answer, error: ok ? undefined : `${w.name} could not finish this one. Your money is back on your balance.`, usd: r.usd }))) return;
    if (quiet) return;
    if (ok) await remember(userId, runId, ask, mem);
    await tell(userId, taskId, runId, skip);
  } catch (e) {
    alarm('RUN', runId, e);
    await rest();
    if (await finish(userId, taskId, runId, { answer: '', error: 'The worker could not start. Your money is back on your balance.', usd: 0 }) && !quiet) await tell(userId, taskId, runId, skip);
  }
}

/** Builder: the files it wrote become a new version of the task's site. */
async function performBuild(userId: string, taskId: string, runId: string, x: Extra = {}) {
  const { steps, save, rest } = stepsOf(runId);
  const [task] = await q('select t.title, r.ask, r.price::float8 as price from tasks t join runs r on r.task_id = t.id where t.id = $1 and r.id = $2', [taskId, runId]);
  if (!task) return;
  const skip = x.via === 'discord' ? x.via : undefined;
  const end = async (r: { answer: string; error?: string; usd: number }) => {
    await rest();
    if (await finish(userId, taskId, runId, r)) { if (x.via !== 'desk') await tell(userId, taskId, runId, skip); return true; }
  };
  try {
    const { facts, files, mem } = await brief(userId, taskId, runId, 'builder');
    const now = await siteOf(taskId);
    const site = now ? await filesOf(now.id, now.version) : new Map<string, Buffer>();
    const pictures: string[] = [];
    for (const f of await asAssets(files)) {
      pictures.push(f.path);
      if (!site.has(f.path) || files.some((x) => x.name === f.name && x.run === runId)) site.set(f.path, f.data);
    }
    const had = !!now;
    const r = await build({
      facts, ask: task.ask, site, had, pictures, docs: files.filter((f) => !PICTURE.test(f.name) && !/\.mp[34]$/i.test(f.name)),
      maxUsd: (task.price / 1e6) * 0.6,
      onStep(s) { steps[s.n] = { ...s, text: s.text.slice(0, 300) }; save(); },
    });
    if (r.error) {
      if (r.error !== 'pictures') alarm('BUILD', runId, r.error);
      if (r.error === 'pictures') return void (await end({ answer: '', error: 'These pictures are too large for one site. Use fewer or smaller ones. Your money is back on your balance.', usd: 0 }));
      return void (await end({ answer: '', error: `Builder could not finish this one.${had ? ' Your site is as it was.' : ''} Your money is back on your balance.`, usd: r.usd }));
    }
    if (!r.changed && !had) return void (await end({ answer: '', error: `${r.answer} Your money is back on your balance.`, usd: r.usd }));
    let note: string | undefined;
    if (r.changed) {
      await saveSite(userId, taskId, task.title, r.site, r.shot);
      note = await refresh(taskId);
    }
    const s = await siteOf(taskId);
    const where = s && s.live !== null && !note ? `\n\nOnline at ${publicUrl(s.slug)}` : '';
    if (!(await end({ answer: r.answer + (note ? `\n\n${note}` : where), usd: r.usd }))) return;
    // A question that changed nothing costs nothing.
    if (!r.changed) await tx(async (t) => { if (!(await settleTokens(t, runId, 1, titleOf(task.ask)))) await refund(t, userId, task.price, titleOf(task.ask), runId); await t(`update runs set opts = '{"back": true}' where id = $1`, [runId]); });
    if (x.via !== 'desk') await remember(userId, runId, task.ask, mem);
  } catch (e) {
    alarm('BUILD', runId, e);
    await end({ answer: '', error: 'Builder could not start. Your money is back on your balance.', usd: 0 });
  }
}

/** Studio: one picture or one video per message. */
async function performStudio(userId: string, taskId: string, runId: string, x: Extra = {}) {
  const { steps, save, rest } = stepsOf(runId);
  const [run] = await q('select ask, opts from runs where id = $1', [runId]);
  if (!run) return;
  const end = async (r: { answer: string; error?: string; usd: number }) => {
    await rest();
    if (await finish(userId, taskId, runId, r) && x.via !== 'agent' && x.via !== 'desk') await tell(userId, taskId, runId, x.via === 'discord' ? x.via : undefined);
  };
  try {
    const shot = readShot(run.opts?.shot);
    const past = await q(`select opts->>'order' as o from runs where task_id = $1 and status = 'done' and opts ? 'order' and (opts->'shot'->>'kind' = 'voice') = $2 order by created_at`, [taskId, shot.kind === 'voice']);
    const given = await q('select data from files where run_id = $1 and not made order by at limit 4', [runId]);
    // Without a new picture, a wish is about the last one. A video cannot be taken further, so it starts again from its order.
    const [last] = given.length ? [] : await q('select name, data from files where task_id = $1 and made order by at desc limit 1', [taskId]);
    const from = shot.kind === 'voice' ? [] : given.length ? given : last && PICTURE.test(last.name) ? [last] : [];
    const r = await shoot({
      ask: run.ask, shot, own: !!given.length, past: past.slice(-3).map((p) => p.o as string), from: from.map((f) => Buffer.from(f.data)),
      onStep(s) { steps[s.n] = { ...s, text: s.text.slice(0, 300) }; save(); },
      onFile: keep(userId, taskId, runId, new Set(), 0, 40_000_000).onFile,
    });
    if (r.order) await q(`update runs set opts = opts || jsonb_build_object('order', $2::text) where id = $1`, [runId, r.order]);
    if (r.error) alarm('STUDIO', runId, r.error);
    await end({ answer: r.answer, usd: r.usd, error: r.declined ? `${r.declined} Your money is back on your balance.` : r.error ? 'Studio could not finish this one. Your money is back on your balance.' : undefined });
  } catch (e) {
    alarm('STUDIO', runId, e);
    await end({ answer: '', error: 'Studio could not start. Your money is back on your balance.', usd: 0 });
  }
}

interface Part { title: string; job: string; state?: 'done' | 'failed' | 'skipped'; note?: string; tries?: number }
/** A server may work for 800 seconds. A new part starts only while there is room for all of it. */
const SHIFT = 470_000;
const REPORT = `You finish a big task whose parts were done one after another. You get the request and what each part found.
Answer the request itself, in plain English: the result first, then what it rests on. Keep numbers, names, dates and addresses exactly as the parts give them, and add nothing they do not say. Where parts disagree or a part is missing, say so.
If the parts together are more than a page, save the full version with save_document, unless the user asked for something else, and keep the answer to the main points. End with "Sources:" and the addresses that matter most, when the parts name any.`;
/**
 * Works through a big task part by part. Every finished part is saved, so when this server's time is up,
 * or it breaks, the schedule goes on with the next part on another one.
 */
export async function performBig(userId: string, taskId: string, runId: string) {
  const began = Date.now();
  const [task] = await q(`select t.worker, r.ask, r.job, r.steps, r.price::float8 as price from tasks t join runs r on r.task_id = t.id where t.id = $1 and r.id = $2 and r.status = 'working'`, [taskId, runId]);
  if (!task) return;
  const ask: string = task.ask;
  const parts: Part[] = task.job.parts;
  // Steps of a part that broke off halfway start over.
  const { steps, save, rest } = stepsOf(runId, (task.steps as (Note | null)[]).filter((s): s is Note => !!s && s.do === 'part' && s.state !== 'start').map((s, n) => ({ ...s, n })));
  const store = () => q(`update runs set job = jsonb_set(job, '{parts}', $2::jsonb), busy_until = now() + interval '7 minutes' where id = $1 and status = 'working' returning coalesce((job->>'wrap')::boolean, false) as wrap, cost_usd as usd`, [runId, JSON.stringify(parts)]);
  const spend = (usd: number) => q('update runs set cost_usd = cost_usd + $2 where id = $1', [runId, usd]);
  const budget = (task.price / 1e6) * 0.85;
  try {
    if (!parts.length) {
      const { w, facts } = await brief(userId, taskId, runId, task.worker);
      const p = await split(`${facts}\n\nThe request:\n${ask}`, w.name);
      parts.push(...p.parts);
      await spend(p.usd);
    }
    for (const [i, part] of parts.entries()) {
      if (part.state) continue;
      if (Date.now() - began > SHIFT) {
        await rest();
        await q('update runs set busy_until = now() where id = $1', [runId]);
        return;
      }
      const head: Note = { n: steps.length, do: 'part', text: part.title, state: 'start', part: i };
      part.tries = (part.tries ?? 0) + 1;
      const [now] = await store();
      if (!now) return; // Closed meanwhile.
      if (now.wrap || part.tries > 2 || now.usd > budget - 0.03) {
        part.state = now.wrap ? 'skipped' : 'failed';
        steps.push({ ...head, state: 'failed' });
        save();
        continue;
      }
      steps.push(head);
      save();
      const { role, facts, tools, files, said, sealed } = await brief(userId, taskId, runId, task.worker);
      const before = parts.slice(0, i).filter((p) => p.note).map((p) => `## ${p.title}\n${p.note!.slice(0, 5000)}`).join('\n\n');
      const base = steps.length;
      // Work on a file from an earlier part gives a newer version of it.
      const older = new Set(files.map((f) => f.name));
      const k = keep(userId, taskId, runId, new Set(), i * 100);
      const r = await work({
        role: { about: `${role.about}\nYou are doing one part of a bigger job. Do only this part and report everything the next worker needs: numbers, names, dates and addresses.`, web: role.web, check: role.check, tools },
        desk: role.desk, documents: role.documents, alone: true, files, said: [ask, ...said], sealed,
        ask: `${facts}\n\nThe whole request, for context only:\n${ask}${before ? `\n\nWhat earlier parts found:\n${before.slice(-16_000)}` : ''}\n\nThe request now:\n${part.job}`,
        maxUsd: Math.min(0.12, Math.max(0.02, (budget - 0.03 - now.usd) / parts.slice(i).filter((p) => !p.state).length)),
        onStep(s) {
          steps[base + s.n] = { ...s, n: base + s.n, text: s.text.slice(0, 300), part: i };
          save();
        },
        ...k,
        async onFile(name, data) {
          if (older.has(fileName(name))) await q('delete from files where task_id = $1 and run_id = $2 and name = $3 and made', [taskId, runId, fileName(name)]);
          await k.onFile(name, data);
        },
      }).catch((e) => ({ answer: '', error: String(e), usd: 0 }));
      if (r.error) alarm('PART', runId, r.error);
      await spend(r.usd);
      part.state = r.answer && !r.error ? 'done' : 'failed';
      part.note = r.answer.slice(0, 8000);
      steps[base - 1] = { ...head, state: part.state };
      save();
      await rest();
      await store();
    }
    const done = parts.filter((p) => p.state === 'done');
    if (!done.length) throw new Error('No part of a big task could be done.');
    if (Date.now() - began > SHIFT) {
      await rest();
      await q('update runs set busy_until = now() where id = $1', [runId]);
      return;
    }
    await store();
    const { role, mem, facts, files } = await brief(userId, taskId, runId, task.worker);
    const base = steps.length;
    const missing = parts.filter((p) => p.state !== 'done').map((p) => `- ${p.title}: ${p.state === 'skipped' ? 'left out, because the user asked to finish early' : 'could not be done'}`);
    const r = await work({
      role: { about: REPORT }, documents: true, alone: true, files,
      ask: `${facts}\n\nThe worker's own rules for its answers:\n${role.about.slice(0, 1500)}\n\nThe request:\n${ask}\n\nWhat the parts found:\n${done.map((p) => `## ${p.title}\n${p.note}`).join('\n\n').slice(0, 40_000)}${missing.length ? `\n\nParts that are missing:\n${missing.join('\n')}` : ''}`,
      maxUsd: 0.06,
      onStep(s) {
        steps[base + s.n] = { ...s, n: base + s.n, text: s.text.slice(0, 300) };
        save();
      },
      ...keep(userId, taskId, runId, new Set(), 900),
    });
    await rest();
    if (r.error) alarm('RUN', runId, r.error);
    if (!(await finish(userId, taskId, runId, { answer: r.answer, error: r.error ? 'The parts were done, but the report could not be finished. Your money is back on your balance.' : undefined, usd: r.usd }))) return;
    if (!r.error) await remember(userId, runId, ask, mem);
    await tell(userId, taskId, runId);
  } catch (e) {
    alarm('RUN', runId, e);
    await rest();
    if (await finish(userId, taskId, runId, { answer: '', error: 'This big task could not be done. Your money is back on your balance.', usd: 0 })) await tell(userId, taskId, runId);
  }
}
/** Leaves out the parts that have not started and writes the answer from what is there. */
export async function wrapUp(userId: string, id: string) {
  const [r] = await q(`update runs r set job = jsonb_set(r.job, '{wrap}', 'true') from tasks t where t.id = r.task_id and t.id = $1 and t.user_id = $2 and r.status = 'working' and r.job is not null returning r.id`, [id, userId]);
  if (!r) throw new Say('This task is already finished.', 409);
}

/** Writes to the user's chat app about a task that came from there, ran by itself, or needs an approval. */
export async function tell(userId: string, taskId: string, runId: string, skip?: 'discord') {
  const [r] = await q(`select t.title, case when t.via = 'desk' then 'web' else t.via end as via, r.answer, r.error, r.job is not null as big, exists (select 1 from plans where task_id = t.id) as planned from runs r join tasks t on t.id = r.task_id where r.id = $1`, [runId]);
  if (!r) return;
  const wait = await q(`select id, task_id, summary, args from approvals where run_id = $1 and status = 'waiting' order by at`, [runId]);
  // Nobody waits half an hour in front of the page, so a big task always says when it is done.
  const all = r.planned || r.big;
  if (all || (r.via !== 'web' && r.via !== skip)) await notify(userId, `${all ? r.title + '\n\n' : ''}${r.error ?? r.answer}`, { task: taskId, only: all ? undefined : r.via });
  for (const a of wait) await notify(userId, '', { approval: a, task: taskId, skip });
}

/** The user's answer to a worker that asked first. An approved action runs once, with the values the user saw. */
export async function decide(userId: string, id: string, yes: boolean) {
  const [a] = await q(`update approvals set status = $3, done_at = now() where id = $1 and user_id = $2 and status = 'waiting' returning *`, [id, userId, yes ? 'doing' : 'rejected']);
  if (!a) throw new Say('This was already answered.', 409);
  let result = 'Rejected. Nothing was done.';
  if (yes) {
    try {
      result = await doAction(userId, a.app, a.action, a.args);
      await q(`update approvals set status = 'done', result = $2 where id = $1`, [id, result]);
    } catch (e) {
      alarm('ACTION', id, e);
      result = e instanceof Say ? e.message : `It did not work. ${String((e as Error).message ?? e).slice(0, 200)}`;
      await q(`update approvals set status = 'failed', result = $2 where id = $1`, [id, result]);
    }
  } else await q('update approvals set result = $2 where id = $1', [id, result]);
  const [run] = await q(`select 1 from runs where task_id = $1 and status = 'working'`, [a.task_id]);
  if (!run) {
    await settle(q, a.task_id);
    await q('update tasks set unread = false where id = $1', [a.task_id]);
  }
  return { result, task: a.task_id as string };
}

/** A request about a coin or a wallet as something to look at, or the reason why not. */
async function quickWatch(ask: string, found: { address: string } | { coin: string }, w: Watch): Promise<Quick | string> {
  // "5%" is a move, not a price.
  const move = ask.match(/(\d+(?:\.\d+)?)\s*%/);
  const rule = move || w.number === null || w.number <= 0 || (w.rule !== 'below' && w.rule !== 'above') ? 'changes' : w.rule;
  const number = move ? Math.max(0.5, Number(move[1])) : rule === 'changes' ? null : w.number;
  const make = (kind: 'coin' | 'wallet', id: string, name: string, x: Partial<Quick> = {}): Quick => ({ kind, id, name, url: linkOf(id, kind), what: kind === 'coin' ? `${name} price` : name, rule, number, text: null, ...x });
  if ('coin' in found) return make('coin', found.coin, found.coin);
  const says = /\b(token|coin|price|market cap)\b/i.test(ask) || rule !== 'changes' || !!move;
  if (!/\bwallet\b/i.test(ask)) {
    const t = await findToken(found.address);
    if (t) return make('coin', found.address, t.name, { net: t.net, url: t.url });
    if (says) return tokensOpen() ? 'I could not find a market for that token.' : 'Tokens by their address are not open yet. Name a coin such as ETH, or say that this is a wallet.';
  }
  return make('wallet', found.address, 'Wallet ' + short(found.address), { rule: 'changes', number: null });
}

/** A watch over the safety of a token, not its price. It needs no plan from a model. */
async function guardWatch(address: string, ask: string): Promise<Quick | string> {
  if (!tokensOpen()) return 'Tokens by their address are not open yet.';
  const f = await tokenFacts(address, placeIn(ask)).catch(() => undefined);
  return f ? { kind: 'token', id: address, net: f.at, name: f.symbol, url: f.market || f.scan, what: `${f.symbol} on ${f.net}: pools, large wallets and contract`, rule: 'changes', number: null, text: null } : 'I could not find a market for that token.';
}

async function setUpWatch(userId: string, taskId: string, runId: string, ask: string) {
  let usd = 0;
  const fail = (error: string) => finish(userId, taskId, runId, { answer: '', error, usd });
  try {
    const coin = findCoin(ask), guard = !!coin && 'address' in coin && wantsGuard(ask);
    const p = guard ? undefined : await planWatch(ask);
    usd += p?.aiUsd ?? 0;
    if (coin) {
      const quick = guard ? await guardWatch((coin as { address: string }).address, ask) : await quickWatch(ask, coin, p!.watch);
      if (typeof quick === 'string') return await fail(`${quick} Your money is back on your balance.`);
      const r = await lookQuick(quick);
      if (!r.seen) return await fail(`${r.message} Your money is back on your balance.`);
      const every = QUICK_MIN[quick.kind];
      await tx(async (t) => {
        await t('insert into watches (task_id, watch, seen, every_min, next_at, paid_until) values ($1, $2::jsonb, $3::jsonb, $4, $5, $6)', [taskId, JSON.stringify(quick), JSON.stringify(r.seen), every, iso(Date.now() + every * 60_000), iso(Date.now() + DAY)]);
        await t('insert into checks (task_id, status, message, alert) values ($1, $2, $3, $4)', [taskId, r.status, r.message, r.alert]);
        // The name stands above every alert, so it is short.
        if (quick.kind === 'token') await t('update tasks set title = $2 where id = $1', [taskId, `Watch over ${quick.name}`]);
      });
      await finish(userId, taskId, runId, { answer: r.message, usd }, 'watching');
      return;
    }
    const w = p!.watch;
    if (w.url && !/^https?:\/\//i.test(w.url)) w.url = 'https://' + w.url;
    if (!w.url) return await fail('I need the full address of the page to watch. Your money is back on your balance.');
    if ((w.rule === 'below' || w.rule === 'above') && w.number === null) w.rule = 'changes';
    const r = await lookAt(w);
    usd += r.usd;
    if (!r.seen) return await fail(`${r.message} Your money is back on your balance.`);
    const every = r.read === 'browser' ? BROWSER_MIN : EVERY[0];
    await tx(async (t) => {
      await t('insert into watches (task_id, watch, seen, every_min, next_at, paid_until) values ($1, $2::jsonb, $3::jsonb, $4, $5, $6)', [taskId, JSON.stringify(w), JSON.stringify(r.seen), every, iso(Date.now() + every * 60_000), iso(Date.now() + DAY)]);
      await t('insert into checks (task_id, status, message, alert) values ($1, $2, $3, $4)', [taskId, r.status, r.message, r.alert]);
    });
    await finish(userId, taskId, runId, { answer: r.message, usd }, 'watching');
  } catch (e) {
    alarm('WATCH', taskId, e);
    await fail('I could not set this watch up. Your money is back on your balance.');
  }
}

/** One look at a watched page. The row was claimed by tick(), so nobody else is looking. */
async function look(w: Row) {
  const stop = async (message: string) => {
    await q('update watches set is_on = false, locked_until = null where task_id = $1', [w.task_id]);
    await q(`update tasks set status = 'paused', unread = true, updated_at = now() where id = $1`, [w.task_id]);
    await q(`insert into checks (task_id, status, message, alert) values ($1, 'paused', $2, true)`, [w.task_id, message]);
    await notify(w.user_id, `${w.title}\n\n${message}`, { task: w.task_id });
  };
  if (new Date(w.paid_until).getTime() <= Date.now()) {
    const until = iso(Date.now() + DAY);
    try {
      await tx(async (t) => {
        await charge(t, w.user_id, WORKERS.monitor.micros, w.title, `watch:${w.task_id}:${until}`, w.task_id);
        await t('update watches set paid_until = $2 where task_id = $1', [w.task_id, until]);
      });
    } catch (e) {
      if (e instanceof Say) return stop('This watch is off because your balance ran out.');
      throw e;
    }
  }
  const quick = w.watch.kind ? (w.watch as Quick) : undefined;
  const r = quick ? { ...(await lookQuick(quick, (w.seen ?? undefined) as QuickSeen | undefined)), read: 'none' as const, usd: 0 } : await lookAt(w.watch as Watch, (w.seen ?? undefined) as Seen | undefined).catch((e) => ({ status: 'failed' as const, alert: false, message: String(e?.message ?? e).slice(0, 200), seen: undefined, read: 'none' as const, usd: 0 }));
  const bad = r.status === 'failed' || r.status === 'unclear';
  // An exchange or a network that is down comes back by itself, so these get a day of tries.
  const most = quick ? Math.ceil(DAY / 60_000 / w.every_min) : 5;
  const every = r.read === 'browser' ? Math.max(w.every_min, BROWSER_MIN) : w.every_min;
  await tx(async (t) => {
    await t('update watches set seen = coalesce($2::jsonb, seen), every_min = $3, next_at = $4, locked_until = null, fails = $5 where task_id = $1', [w.task_id, r.seen ? JSON.stringify(r.seen) : null, every, iso(Date.now() + every * 60_000), bad ? w.fails + 1 : 0]);
    // Looked at every few minutes, so only what matters is written down.
    if (!quick || r.alert || (bad && !w.fails)) await t('insert into checks (task_id, status, message, alert, cost_usd) values ($1, $2, $3, $4, $5)', [w.task_id, r.status, r.message, r.alert, r.usd]);
    if (r.alert) await t('update tasks set unread = true, updated_at = now() where id = $1', [w.task_id]);
  });
  if (r.alert) await notify(w.user_id, `${w.title}\n\n${r.message}`, { task: w.task_id });
  if (bad && w.fails + 1 >= most) await stop(quick ? `This watch is off because ${quick.name} could not be read for a day.` : 'This watch is off because the page could not be read five times in a row.');
}

/** Starts one scheduled task. Its row was claimed by tick(). */
async function runPlan(p: Row) {
  const after = (note: string | null, on = true) => q('update plans set next_at = $2, locked_until = null, is_on = $3, note = $4 where task_id = $1', [p.task_id, iso(nextRun(p.spec, p.tz, Date.now())), on, note]);
  try {
    // It keeps to the model that it was planned with.
    const [first] = await q(`select coalesce((opts->>'best')::boolean, false) as best from runs where task_id = $1 order by created_at limit 1`, [p.task_id]);
    const go = await replyTask(p.user_id, p.task_id, p.ask, [], undefined, undefined, !!first?.best);
    await after(null);
    await go();
  } catch (e) {
    if (!(e instanceof Say)) throw e;
    // No money: it stops until the user switches it on again. Anything else: this turn is skipped.
    const broke = e.code === 'balance';
    await after(broke ? 'Off, because your balance ran out.' : `Skipped last time. ${e.message}`, !broke);
    if (broke) await notify(p.user_id, `${p.title}\n\nThis task is off because your balance ran out.`, { task: p.task_id });
  }
}

/** Runs every minute: looks at pages that are due and closes tasks whose server went away. */
export async function tick(most = 12) {
  // First, so that a part has this server's whole time.
  const jobs = await q(`update runs r set busy_until = now() + interval '7 minutes' from tasks t where t.id = r.task_id and r.id in (select id from runs where status = 'working' and job is not null and busy_until < now() order by busy_until limit 5 for update skip locked) returning r.id, r.task_id, t.user_id, r.job->>'team' as team`);
  const big = Promise.all(jobs.map((j) => (j.team ? performTeam : performBig)(j.user_id, j.task_id, j.id).catch((e) => alarm('BIG', j.id, e))));
  const claim = (n: number, which: string) => q(
    `update watches w set locked_until = now() + interval '5 minutes' from tasks t
     where t.id = w.task_id and w.task_id in (select task_id from watches where is_on and ${which} and next_at <= now() and (locked_until is null or locked_until < now()) order by next_at limit $1 for update skip locked)
     returning w.*, t.user_id, t.title`,
    [n],
  );
  const [pages, quicks] = await Promise.all([claim(most, `watch->>'kind' is null`), claim(200, `watch->>'kind' is not null`)]);
  const due = [...quicks, ...pages];
  await Promise.all(due.map((w) => look(w).catch((e) => alarm('LOOK', w.task_id, e))));
  const plans = await q(
    `update plans p set locked_until = now() + interval '5 minutes' from tasks t
     where t.id = p.task_id and p.task_id in (select task_id from plans where is_on and next_at <= now() and (locked_until is null or locked_until < now()) order by next_at limit 6 for update skip locked)
     returning p.*, t.user_id, t.title`,
  );
  await Promise.all(plans.map((p) => runPlan(p).catch((e) => alarm('PLAN', p.task_id, e))));
  await checkOrders().catch((e) => alarm('ORDERS', e));
  await flow().catch((e) => alarm('FLOW', e));
  await tend();
  await (await import('../money/hire')).tendHires().catch((e) => alarm('HIRE', e));
  await tendTelegram().catch((e) => alarm('TELEGRAM', String(e).slice(0, 300)));
  await tendDiscord().catch((e) => alarm('DISCORD', String(e).slice(0, 300)));
  await tendOffers().catch((e) => alarm('OFFERS', e));
  await tendTokens().catch((e) => alarm('TOKEN', String(e?.message ?? e).slice(0, 300)));
  await tendAsks().catch((e) => alarm('DESK', e));
  await tendDesks().catch((e) => alarm('DESKS', e));
  await ensureImage().catch((e) => alarm('IMAGE', e));
  const lost = await q(`select r.id, r.task_id, t.user_id from runs r join tasks t on t.id = r.task_id where r.status = 'working' and r.created_at < now() - (case when r.job is null then interval '14 minutes' else interval '80 minutes' end) limit 20`);
  for (const r of lost) await finish(r.user_id, r.task_id, r.id, { answer: '', error: 'The worker stopped before it was done. Your money is back on your balance.', usd: 0 });
  await q(`update approvals set status = 'failed', result = 'We could not see whether this went through. Look in the app before you try again.' where status = 'doing' and done_at < now() - interval '3 minutes'`);
  await q(`delete from proofs where expires_at < now()`);
  await q(`delete from sessions where expires_at < now()`);
  await q(`delete from limits where until < now()`);
  await q(`delete from looks where at < now() - interval '7 days'`);
  await q(`delete from files where task_id is null and at < now() - interval '1 day'`);
  await q(`update freed set net = null where net is not null and at < now() - interval '1 day'`);
  await q(`delete from faults where last_at < now() - interval '30 days'`);
  await q(`insert into settings (key, value) values ('tick', now()::text) on conflict (key) do update set value = excluded.value`);
  await q(`delete from frames where at < now() - interval '30 days'`);
  await big;
  return { looked: due.length, started: plans.length, closed: lost.length, parts: jobs.length };
}

/** Switches a scheduled task on or off, or changes its time. */
export async function setPlan(userId: string, id: string, o: { on?: boolean; spec?: Spec; tz?: string }) {
  const [p] = await q('select p.* from plans p join tasks t on t.id = p.task_id where p.task_id = $1 and t.user_id = $2', [id, userId]);
  if (!p) throw new Say('That schedule is gone.', 404);
  const spec = o.spec ?? p.spec;
  const tz = o.tz ?? p.tz;
  await q('update plans set is_on = $2, spec = $3::jsonb, tz = $4, next_at = $5, note = null where task_id = $1', [id, o.on ?? p.is_on, JSON.stringify(spec), tz, iso(nextRun(spec, tz, Date.now()))]);
}

export async function setWatch(userId: string, id: string, o: { on?: boolean; every?: number }) {
  const [w] = await q(`select w.is_on, w.watch->>'kind' as kind from watches w join tasks t on t.id = w.task_id where w.task_id = $1 and t.user_id = $2`, [id, userId]);
  if (!w) throw new Say('That watch is gone.', 404);
  if (o.every !== undefined) {
    if (!(w.kind ? QUICK_EVERY : EVERY).includes(o.every as never) || (w.kind === 'wallet' && o.every < QUICK_MIN.wallet)) throw new Say('Choose how often from the list.');
    await q(`update watches set every_min = $2::int, next_at = now() + $2::int * interval '1 minute' where task_id = $1`, [id, o.every]);
  }
  if (o.on !== undefined && o.on !== w.is_on) {
    await q(`update watches set is_on = $2, fails = 0, locked_until = null, next_at = case when $2 then now() else next_at end where task_id = $1`, [id, o.on]);
    await q('update tasks set status = $2, updated_at = now() where id = $1', [id, o.on ? 'watching' : 'paused']);
  }
}

/** Everything the dashboard shows. */
export const siteNotice = async (): Promise<string | null> => (await q(`select value from settings where key = 'notice'`))[0]?.value || null;
/** A name to show for an account whose owner gave none: the start and end of its wallet, or its email. */
const shortWay = (v?: string) => (!v ? '' : v.includes('@') || v.length < 20 ? v : v.slice(0, 6) + '...' + v.slice(-4));
export async function overview(userId: string) {
  const [trial, [notice], [money], tasks, watches, plans, approvals, files, workers, ledger, memory, week, on, mail, [ways], bill, offers, coin] = await Promise.all([
    trialView(q, userId),
    q(`select value from settings where key = 'notice'`),
    q('select coalesce(sum(micros), 0)::float8 as n from ledger where user_id = $1', [userId]),
    q(`select t.id, t.worker, t.title, t.status, t.unread, t.updated_at, coalesce(-(select sum(l.micros) from ledger l where l.user_id = t.user_id and (l.ref in (select r.id from runs r where r.task_id = t.id) or l.ref in (select 'back:' || r.id from runs r where r.task_id = t.id) or l.ref like 'watch:' || t.id || ':%')), 0)::float8 as spent,
         (select sum(x.units - x.back)::text from token_runs x join runs r on r.id = x.run_id where r.task_id = t.id and x.payer = t.user_id) as coins,
         case when t.unread then (select c.message from checks c where c.task_id = t.id and c.alert order by c.id desc limit 1) end as alert,
         (select left(r.answer, 420) from runs r where r.task_id = t.id and r.status = 'done' and r.error is null and r.answer <> '' order by r.created_at desc limit 1) as peek,
         (select jsonb_build_object('id', f.id, 'name', f.name) from files f where f.task_id = t.id and f.made and f.name ~* '\.(png|jpe?g|webp|mp4)$' order by f.at desc limit 1) as pic,
         (select s.token || '/' || s.version from sites s where s.task_id = t.id) as site
       from tasks t where t.user_id = $1 order by t.updated_at desc limit 60`, [userId]),
    q('select w.task_id as id, t.title, w.watch, w.every_min, w.is_on, w.next_at, w.seen from watches w join tasks t on t.id = w.task_id where t.user_id = $1 order by w.is_on desc, w.next_at limit 60', [userId]),
    q('select p.task_id as id, t.title, t.worker, p.spec, p.tz, p.is_on, p.next_at, p.note, (select r.opts ? \'best\' from runs r where r.task_id = t.id order by r.created_at limit 1) as best from plans p join tasks t on t.id = p.task_id where t.user_id = $1 order by p.is_on desc, p.next_at limit 60', [userId]),
    q(`select a.id, a.task_id as task, a.app, a.summary, a.args, a.at, t.worker from approvals a join tasks t on t.id = a.task_id where a.user_id = $1 and a.status = 'waiting' order by a.at desc limit 20`, [userId]),
    q('select f.id, f.name, f.size, f.at, f.task_id as task, f.made, t.worker from files f join tasks t on t.id = f.task_id where f.user_id = $1 order by f.at desc limit 100', [userId]),
    q('select id, name, about, uses from workers where user_id = $1 order by at', [userId]),
    q('select id::int as id, micros::float8 as micros, label, at from ledger where user_id = $1 order by id desc limit 30', [userId]),
    q('select id, line from memory where user_id = $1 order by at', [userId]),
    q(`select at, micros::float8 as micros from ledger where user_id = $1 and at > now() - interval '7 days' and ((micros < 0 and ref !~ '^(out|freeend):') or ref like 'back:%')`, [userId]),
    q('select app from apps where user_id = $1 and is_on', [userId]),
    appOpen('gmail', userId),
    q('select count(*)::int as n, (array_agg(value order by at))[1] as who from identities where user_id = $1', [userId]),
    // What each worker cost since the first of the month, where the user is. Work that was paid back is not on it.
    q(`select case when l.ref like 'desk:%' then 'computer' else coalesce(t.worker, 'gone') end as worker, count(*) filter (where l.micros < 0)::int - count(*) filter (where l.micros > 0)::int as n, -sum(l.micros)::float8 as micros
       from ledger l left join runs r on r.id = case when l.ref like 'back:%' then substr(l.ref, 6) else l.ref end
       left join tasks t on t.id = coalesce(r.task_id, case when l.ref like 'watch:%' then split_part(l.ref, ':', 2) end)
       where l.user_id = $1 and ((l.micros < 0 and l.ref !~ '^(out|freeend):') or l.ref like 'back:%') and l.at >= (select date_trunc('month', now() at time zone tz) at time zone tz from users where id = $1)
       group by 1 having sum(l.micros) < 0 order by 3 desc`, [userId]),
    // The user's own ones that are up or on their way, and those of others that worked for them.
    q(`select o.slug, o.name, o.uses, o.hired, o.user_id = $1 as mine, o.worker_id as of, case when o.blocked is not null then 'blocked' else o.status end as status, o.user_id = $1 and w.id is not null and (w.name, w.about, w.uses) is distinct from (o.name, o.about, o.uses) as old
       from offers o left join workers w on w.id = o.worker_id where o.user_id = $1 or 'pub:' || o.slug in (select worker from tasks where user_id = $1)`, [userId]),
    tokensOf(userId),
  ]);
  return { trial, offers, coin, canBurn: !!token(), ways: ways.n as number, who: shortWay(ways.who), apps: on.map((r) => r.app as string), mail, notice: notice?.value || null, balance: money.n, tasks: tasks.map(({ coins, ...t }) => ({ ...t, coins: coins === null ? null : whole(coins) })), watches: watches.map((w) => ({ id: w.id, title: w.title, url: w.watch.url, what: w.watch.what, kind: w.watch.kind ?? 'page', every: w.every_min, on: w.is_on, next: w.next_at, value: w.seen?.value })), plans: plans.map((p) => ({ id: p.id, title: p.title, worker: p.worker, spec: p.spec, tz: p.tz, on: p.is_on, next: p.next_at, note: p.note, best: !!p.best })), approvals, files, workers, ledger, memory, week, bill };
}

export async function taskView(userId: string, id: string) {
  const [task] = await q('select id, worker, title, status, unread, created_at from tasks where id = $1 and user_id = $2', [id, userId]);
  if (!task) throw new Say('That task is gone.', 404);
  if (task.unread) await q('update tasks set unread = false where id = $1', [id]);
  const [runs, frames, files, approvals, [plan], watch, checks, site, share] = await Promise.all([
    q(`select id, ask, status, steps, answer, error, price::float8 as price, live, opts->'shot' as shot, opts->>'who' as who, coalesce((opts->>'best')::boolean, false) as best, case when job->>'team' = 'true' then null else jsonb_array_length(job->'parts') end as parts, case when job->>'team' = 'true' then job->'parts' end as team, job->'next' as next, coalesce((job->>'wrap')::boolean, false) as wrap, created_at, done_at from runs where task_id = $1 order by created_at`, [id]),
    q('select f.run_id as run, f.n, f.url from frames f join runs r on r.id = f.run_id where r.task_id = $1 order by f.at', [id]),
    q('select id, run_id as run, name, size, made from files where task_id = $1 order by at', [id]),
    q('select id, run_id as run, app, action, args, summary, status, result from approvals where task_id = $1 order by at', [id]),
    q('select spec, is_on as on, next_at as next, note from plans where task_id = $1', [id]),
    q('select watch, seen, every_min, is_on, next_at from watches where task_id = $1', [id]),
    q('select id::int as id, at, status, message, alert from checks where task_id = $1 order by id desc limit 40', [id]),
    siteView(id),
    shareOf(id),
  ]);
  const [slips, paid] = await Promise.all([receiptsOf(runs.map((r) => r.id)), q('select run_id, payer = $2 as mine from token_runs where run_id = any($1::text[])', [runs.map((r) => r.id), userId])]);
  return { ...task, site, share, runs: runs.map((r) => ({ ...r, receipt: slips[r.id] ?? null, coin: !!paid.find((x) => x.run_id === r.id)?.mine })), frames, files, approvals, plan: plan ?? null, checks, watch: watch[0] ? { ...watch[0].watch, value: watch[0].seen?.value, every: watch[0].every_min, on: watch[0].is_on, next: watch[0].next_at } : null };
}
