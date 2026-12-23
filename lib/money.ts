import type { Q } from './db';
import { Say } from './http';

export const WORKERS = {
  researcher: { name: 'Researcher', micros: 80_000 },
  monitor: { name: 'Web Monitor', micros: 20_000 },
} as const;
export type WorkerId = keyof typeof WORKERS;

export const addMoney = (t: Q, userId: string, micros: number, label: string, ref: string) =>
  t('insert into ledger (user_id, micros, label, ref) values ($1, $2, $3, $4) on conflict (ref) do nothing', [userId, micros, label.slice(0, 120), ref]);

/** Takes money if there is enough. The user row is locked, so two tasks cannot spend the same dollar. */
export async function charge(t: Q, userId: string, micros: number, label: string, ref: string) {
  await t('select id from users where id = $1 for update', [userId]);
  const [b] = await t('select coalesce(sum(micros), 0)::float8 as n from ledger where user_id = $1', [userId]);
  if (b.n < micros) throw new Say('Your balance is too low for this task.', 402, 'balance');
  await addMoney(t, userId, -micros, label, ref);
}
/** Gives a charge back. The same charge can only be returned once. */
export const refund = (t: Q, userId: string, micros: number, label: string, ref: string) => addMoney(t, userId, micros, `Returned: ${label}`, `back:${ref}`);
