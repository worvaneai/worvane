import type { Q } from '../core/db';
import { Say } from '../core/http';

export const addMoney = (t: Q, userId: string, micros: number, label: string, ref: string) =>
  t('insert into ledger (user_id, micros, label, ref) values ($1, $2, $3, $4) on conflict (ref) do nothing', [userId, micros, label.slice(0, 120), ref]);

/* A new account gets $1.50 for three tasks of any kind. Replies in a task belong to it. Once the third is finished, what is left goes back.
   The list of tasks is kept apart from the tasks themselves, so deleting one does not make room for another. */
export const FREE = 1_500_000;
export const FREE_TASKS = 3;
export const FREE_LABEL = 'Free credit for three tasks';

const balanceOf = async (t: Q, userId: string) => (await t('select coalesce(sum(micros), 0)::float8 as n from ledger where user_id = $1', [userId]))[0].n as number;
/** What is left of the free credit. It is spent before money that was paid in. What an account was given stands in its ledger, so a later change of the amount leaves older accounts as they are. */
async function freeLeftOf(t: Q, userId: string, balance: number) {
  const [r] = await t(`select coalesce(-sum(micros) filter (where ref !~ '^(pay|gift|free|freeend|out|outback):'), 0)::float8 as spent, coalesce(sum(micros) filter (where ref like 'free:%'), 0)::float8 as given from ledger where user_id = $1`, [userId]);
  return Math.max(0, Math.min(balance, r.given - r.spent));
}
const trialOf = async (t: Q, userId: string) => (await t('select tasks, ended_at from trials where user_id = $1', [userId]))[0] as { tasks: string[]; ended_at: string | null } | undefined;
/** Where somebody stands with the free credit, for the dashboard. */
export async function trialView(t: Q, userId: string) {
  const r = await trialOf(t, userId);
  return r ? { used: r.tasks.length, of: FREE_TASKS, over: !!r.ended_at, left: r.ended_at ? 0 : await freeLeftOf(t, userId, await balanceOf(t, userId)) } : null;
}
/** Takes money if there is enough. The user row is locked, so two tasks cannot spend the same dollar. "task" is what the money is for. */
export async function charge(t: Q, userId: string, micros: number, label: string, ref: string, task?: string) {
  await t('select id from users where id = $1 for update', [userId]);
  const balance = await balanceOf(t, userId);
  if (balance < micros) throw new Say('Your balance is too low for this task.', 402, 'balance');
  const trial = task ? await trialOf(t, userId) : undefined;
  if (trial && !trial.ended_at && !trial.tasks.includes(task!)) {
    if (trial.tasks.length < FREE_TASKS) await t('update trials set tasks = tasks || $2::jsonb where user_id = $1', [userId, JSON.stringify([task])]);
    else if (balance - (await freeLeftOf(t, userId, balance)) < micros) throw new Say('Your three free tasks are used. Add to your balance to go on.', 402, 'balance');
  }
  await addMoney(t, userId, -micros, label, ref);
}
/** After a run ended. A task that brought nothing does not count, and after the third that did, the rest of the free credit goes back. */
export async function closeTrial(t: Q, userId: string, task: string, ok: boolean) {
  await t('select id from users where id = $1 for update', [userId]);
  const trial = await trialOf(t, userId);
  if (!trial || trial.ended_at) return;
  if (!ok && !(await t(`select 1 from runs where task_id = $1 and status = 'done' limit 1`, [task])).length) return void (await t('update trials set tasks = tasks - $2::text where user_id = $1', [userId, task]));
  if (trial.tasks.length < FREE_TASKS || (await t(`select 1 from tasks where user_id = $1 and status = 'working' and id in (select jsonb_array_elements_text(tasks) from trials where user_id = $1) limit 1`, [userId])).length) return;
  const left = Math.floor(await freeLeftOf(t, userId, await balanceOf(t, userId)));
  await t('update trials set ended_at = now() where user_id = $1', [userId]);
  if (left > 0) await addMoney(t, userId, -left, 'Free credit ended after three tasks', 'freeend:' + userId);
}
/** Gives a charge back. The same charge can only be returned once. */
export const refund = (t: Q, userId: string, micros: number, label: string, ref: string) => addMoney(t, userId, micros, `Returned: ${label}`, `back:${ref}`);
