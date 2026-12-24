import { createHmac } from 'node:crypto';
import { q, type Q } from '../core/db';
import { FREE, FREE_LABEL, addMoney } from '../money/money';
import { markKey } from '../core/secret';

export { FREE };
const perDay = () => Math.max(0, Math.floor(Number(process.env.FREE_TASKS_DAY ?? 10)) || 0);
const PER_NET = 2;

/** A mark that says "had one already" and does not show who. It stays when the account is deleted. */
const mark = (s: string) => createHmac('sha256', markKey()).update(s).digest('base64url').slice(0, 32);
/** a.b+x@gmail.com and ab@gmail.com are one person. */
const same = (kind: string, value: string) => {
  const [name, host] = value.toLowerCase().split('@');
  if (kind !== 'email' || !host) return `${kind}:${value}`;
  const g = host === 'gmail.com' || host === 'googlemail.com';
  const box = name.split('+')[0];
  return `email:${g ? box.replace(/\./g, '') + '@gmail.com' : box + '@' + host}`;
};
/** One household has one IPv4 address, or one block of IPv6 addresses. */
export const net = (ip: string) => (ip.includes(':') && !ip.includes('.') ? (ip.includes('::') ? ip.split('::')[0].split(':') : ip.split(':')).slice(0, 4).join(':') : ip);

export async function freeLeft() {
  if (!perDay()) return 0;
  const [r] = await q(`select count(*)::int as n from freed where at > now() - interval '1 day'`);
  return Math.max(0, perDay() - r.n);
}
/** $1.50 to try three tasks with, for a new account: once per sign-in, twice a day per network, and so many a day in all. */
export async function giveFree(t: Q, userId: string, kind: string, value: string, ip: string) {
  if (!perDay()) return false;
  await t('select pg_advisory_xact_lock(727002)');
  const from = mark('net:' + net(ip));
  const [r] = await t(`select count(*)::int as n, count(*) filter (where net = $1)::int as mine from freed where at > now() - interval '1 day'`, [from]);
  if (r.n >= perDay() || r.mine >= PER_NET) return false;
  const [ok] = await t('insert into freed (who, net) values ($1, $2) on conflict (who) do nothing returning who', [mark(same(kind, value)), from]);
  if (ok) {
    await t('insert into trials (user_id) values ($1) on conflict do nothing', [userId]);
    await addMoney(t, userId, FREE, FREE_LABEL, 'free:' + userId);
  }
  return !!ok;
}
/** A sign-in that was added to an account cannot start a new one for more free credit. */
export const noFree = (t: Q, kind: string, value: string) => t(`insert into freed (who, at) values ($1, now() - interval '2 days') on conflict (who) do nothing`, [mark(same(kind, value))]);
/** Whether any money of this account was more than the free credit. */
export const paidOnce = async (userId: string) => !!(await q(`select 1 from ledger where user_id = $1 and micros > 0 and ref not like 'free:%' and ref not like 'back:%' and ref not like 'x402:%' limit 1`, [userId])).length;
