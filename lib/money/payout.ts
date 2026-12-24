import { PublicKey } from '@solana/web3.js';
import { getAddress, isAddress } from 'viem';
import { tellOwner } from '../core/alarm';
import { address as ours, ready } from './chain';
import { q, tx, type Q } from '../core/db';
import { Say, newId } from '../core/http';
import { emailReady, sendMail } from '../channels/mail';
import { addMoney } from './money';
import { notify } from '../channels/notify';

/** Money goes back to people in USDC. The owner sends it by hand, so no key here can empty anything. */
export const OUT_CHAINS = { base: 'Base', solana: 'Solana' } as const;
export const OUT_MIN = 5_000_000;
type Out = keyof typeof OUT_CHAINS;

/** What someone may take out: never more than they paid in and have not taken out yet. Free credit is not money. */
export async function canTake(userId: string, t: Q = q) {
  const [r] = await t(`select coalesce(sum(micros), 0)::float8 as balance, coalesce(sum(micros) filter (where ref like 'pay:%' or ref like 'out:%' or ref like 'outback:%'), 0)::float8 as paid from ledger where user_id = $1`, [userId]);
  return Math.max(0, Math.floor(Math.min(r.balance, r.paid)));
}
const cents = (micros: number) => Math.floor(micros / 10_000) * 10_000;
/** The least someone may take out. For 14 days after a payment it may be less than $5, when it is all that is left:
    consumers in Europe can cancel a payment in that time, whatever the amount. */
export async function leastOut(userId: string, most: number, t: Q = q) {
  const recent = !!(await t(`select 1 from ledger where user_id = $1 and ref like 'pay:%' and at > now() - interval '14 days' limit 1`, [userId])).length;
  return { recent, least: recent && cents(most) > 0 ? Math.min(OUT_MIN, cents(most)) : OUT_MIN };
}
export const myPayouts = (userId: string) => q('select id, micros::float8 as micros, chain, address, status, tx, note, at from payouts where user_id = $1 order by at desc limit 10', [userId]);

function place(chain: string, to: string) {
  if (!Object.hasOwn(OUT_CHAINS, chain)) throw new Say('Choose Base or Solana.');
  if (chain === 'solana') {
    let ok = false;
    try {
      ok = PublicKey.isOnCurve(new PublicKey(to).toBytes());
    } catch {}
    if (!ok) throw new Say('That is not a Solana wallet address.');
  } else {
    if (!isAddress(to)) throw new Say('That is not a wallet address on Base. Copy it again from your wallet.');
    to = getAddress(to);
  }
  if (ready(chain as Out) && ours(chain as Out).toLowerCase() === to.toLowerCase()) throw new Say('That is our own address. Use the address of your wallet.');
  return to;
}

export async function askPayout(userId: string, usd: number, chain: string, to: string) {
  const micros = Math.round(usd * 100) * 10_000;
  const few = (least: number) => new Say(`The least you can withdraw is $${least < OUT_MIN ? (least / 1e6).toFixed(2) : 5}.`);
  if (!Number.isFinite(micros) || micros <= 0) throw few(OUT_MIN);
  to = place(chain, to);
  const id = newId();
  // A wallet that was only just added says nothing about who is asking.
  const known = (await q(`select i.value from identities i join users u on u.id = i.user_id where i.user_id = $1 and (i.at < now() - interval '3 days' or i.at < u.created_at + interval '1 minute')`, [userId])).some((r) => r.value.toLowerCase() === to.toLowerCase());
  await tx(async (t) => {
    await t('select id from users where id = $1 for update', [userId]);
    if ((await t(`select 1 from payouts where user_id = $1 and status = 'waiting'`, [userId])).length) throw new Say('One withdrawal is already on its way. Wait for it, or cancel it first.');
    const most = await canTake(userId, t);
    const { least } = await leastOut(userId, most, t);
    if (micros < least) throw few(least);
    if (micros > most) throw new Say(`You can withdraw up to $${(Math.floor(most / 10_000) / 100).toFixed(2)}.`);
    await t(`insert into payouts (id, user_id, micros, chain, address, known) values ($1, $2, $3, $4, $5, $6)`, [id, userId, micros, chain, to, known]);
    await addMoney(t, userId, -micros, 'Withdrawal', 'out:' + id);
  });
  const money = `$${(micros / 1e6).toFixed(2)}`;
  // Someone who got into the account cannot take money out unseen.
  const text = `A withdrawal of ${money} to ${to} was asked for on your account. Not you? Cancel it on the Balance page now, and write to us on the Help page.`;
  await notify(userId, text);
  if (emailReady()) for (const m of await q(`select value from identities where user_id = $1 and kind = 'email'`, [userId])) await sendMail(m.value, 'Withdrawal from your Worvane balance', text).catch(() => {});
  await tellOwner(`Withdrawal to send: ${money} in USDC on ${OUT_CHAINS[chain as Out]}\n\nSee your owner page.`).catch((e) => console.error('PAYOUT', String(e).slice(0, 200)));
  return { id };
}
/** Puts the money back on the balance. By the user while it waits, or by the owner with a reason. */
export async function returnPayout(id: string, userId: string | null, note: string | null) {
  const user = await tx(async (t) => {
    const [p] = await t(`update payouts set status = 'returned', note = $3, done_at = now() where id = $1 and status = 'waiting' and ($2::text is null or user_id = $2) returning user_id, micros::float8 as micros`, [id, userId, note]);
    if (!p) throw new Say('This withdrawal can no longer be changed.', 409);
    if (p.user_id) await addMoney(t, p.user_id, p.micros, 'Withdrawal returned', 'outback:' + id);
    return p.user_id as string | null;
  });
  if (!userId && user) await notify(user, `Your withdrawal was not sent, and the money is back on your balance.${note ? `\n\n${note}` : ''}`);
}
export async function sentPayout(id: string, link: string) {
  const [p] = await q(`select chain from payouts where id = $1 and status = 'waiting'`, [id]);
  if (!p) throw new Say('This withdrawal can no longer be changed.', 409);
  const hash = p.chain === 'solana' ? link.match(/[1-9A-HJ-NP-Za-km-z]{80,90}/)?.[0] : link.match(/0x[0-9a-fA-F]{64}/)?.[0];
  if (!hash) throw new Say('Paste the transaction, or its link.');
  const [had] = await q('select 1 from payouts where tx = $1', [hash]);
  if (had) throw new Say('That transaction was already used for another withdrawal.');
  const [r] = await q(`update payouts set status = 'sent', tx = $2, done_at = now() where id = $1 and status = 'waiting' returning user_id, micros::float8 as micros`, [id, hash]);
  if (r?.user_id) await notify(r.user_id, `$${(r.micros / 1e6).toFixed(2)} in USDC is on its way to your wallet on ${OUT_CHAINS[p.chain as Out]}.\n\n${p.chain === 'solana' ? 'https://solscan.io/tx/' : 'https://basescan.org/tx/'}${hash}`);
}
