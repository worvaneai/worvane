import { alarm } from '../core/alarm';
import { randomInt } from 'node:crypto';
import { PublicKey } from '@solana/web3.js';
import { parseEventLogs, type Hex } from 'viem';
import { address, erc20, evm, priceOf, ready, sol } from './chain';
import { AMOUNTS, CHAINS, COINS, shown, type ChainId, type Coin } from './coins';
import { q, tx, type Row } from '../core/db';
import { Say, newId } from '../core/http';
import { addMoney } from './money';
import { notify } from '../channels/notify';
import { openAccount, sendToken } from './spl';

const MINUTES = 30;
export const openChains = () => (Object.keys(CHAINS) as ChainId[]).filter(ready);

/** An amount to pay. Its last digits are random, so the payment can be told apart from every other one. */
export async function order(userId: string, usd: number, coin: Coin, chain: ChainId) {
  if (!AMOUNTS.includes(usd)) throw new Say('Choose $5, $20 or $50.');
  if (!Object.hasOwn(COINS, coin) || COINS[coin].at[chain] === undefined) throw new Say('That coin is not on that network.');
  if (!ready(chain)) throw new Say('Adding money is not open on that network yet.', 503);
  const price = await priceOf(coin).catch((e) => {
    console.error('PRICE', e);
    throw new Say('We could not get a price just now. Please try again in a minute.', 503);
  });
  const decimals = COINS[coin].decimals[chain]!;
  // Eight digits after the point at most, so the amount stays readable.
  const step = 10n ** BigInt(Math.max(0, decimals - 8));
  const base = BigInt(Math.ceil((usd / price) * 10 ** Math.min(decimals, 8)));
  for (let i = 0; i < 5; i++) {
    const units = (base + BigInt(randomInt(1, decimals > 6 ? 1000 : 10_000))) * step;
    const [o] = await q(
      `insert into orders (id, user_id, usd_micros, coin, chain, units, price, expires_at) values ($1, $2, $3, $4, $5, $6, $7, now() + $8 * interval '1 minute')
       on conflict do nothing returning id, expires_at`,
      [newId(), userId, usd * 1_000_000, coin, chain, units.toString(), price, MINUTES],
    );
    if (o) return { id: o.id, usd, coin, chain, units: units.toString(), amount: shown(units, decimals), address: address(chain), token: COINS[coin].at[chain], chainId: CHAINS[chain].id, expires: o.expires_at };
  }
  throw new Say('Please try again.', 503);
}

type Found = { state: 'paid'; at: number; late?: number } | { state: 'wait' } | { state: 'bad'; why: string };

async function findEvm(o: Row): Promise<Found> {
  const c = evm(o.chain);
  const hash = o.tx as Hex;
  const r = await c.getTransactionReceipt({ hash }).catch((e) => {
    if (/could not be found|not found/i.test(String(e))) return null;
    throw e;
  });
  if (!r) return { state: 'wait' };
  if (r.status !== 'success') return { state: 'bad', why: 'That payment failed on the network.' };
  const head = await c.getBlockNumber();
  if (head - r.blockNumber + 1n < BigInt(CHAINS[o.chain as ChainId].blocks)) return { state: 'wait' };
  const to = address(o.chain).toLowerCase();
  const units = BigInt(o.units);
  const token = COINS[o.coin as Coin].at[o.chain as ChainId];
  let ok: boolean;
  if (token) ok = parseEventLogs({ abi: erc20, logs: r.logs, eventName: 'Transfer' }).some((l) => l.address.toLowerCase() === token.toLowerCase() && l.args.to.toLowerCase() === to && l.args.value === units);
  else {
    const t = await c.getTransaction({ hash });
    ok = t.to?.toLowerCase() === to && t.value === units;
    // A smart wallet pays through a contract, so there the balance of our address is compared before and after the block.
    if (!ok && r.logs.length) {
      const [a, b] = await Promise.all([c.getBalance({ address: address(o.chain) as Hex, blockNumber: r.blockNumber - 1n }), c.getBalance({ address: address(o.chain) as Hex, blockNumber: r.blockNumber })]);
      ok = b - a === units;
    }
  }
  if (!ok) return { state: 'bad', why: 'That payment does not match this amount and address.' };
  return { state: 'paid', at: Number((await c.getBlock({ blockNumber: r.blockNumber })).timestamp) * 1000 };
}
async function findSol(o: Row): Promise<Found> {
  const t = await sol().getParsedTransaction(o.tx, { commitment: 'finalized', maxSupportedTransactionVersion: 0 });
  if (!t?.meta) return { state: 'wait' };
  if (t.meta.err) return { state: 'bad', why: 'That payment failed on the network.' };
  const me = address('solana');
  const mint = COINS[o.coin as Coin].at.solana;
  let got: bigint;
  if (mint) {
    const sum = (l: any[] | null | undefined): bigint => (l ?? []).filter((b) => b.owner === me && b.mint === mint).reduce((n, b) => n + BigInt(b.uiTokenAmount.amount) as bigint, 0n as bigint);
    got = sum(t.meta.postTokenBalances) - sum(t.meta.preTokenBalances);
  } else {
    const i = t.transaction.message.accountKeys.findIndex((k) => k.pubkey.toBase58() === me);
    got = i < 0 ? 0n : BigInt(t.meta.postBalances[i]) - BigInt(t.meta.preBalances[i]);
  }
  if (got !== BigInt(o.units)) return { state: 'bad', why: 'That payment does not match this amount and address.' };
  return { state: 'paid', at: (t.blockTime ?? 0) * 1000 };
}

/** Looks at the network and credits the payment once it is final. Safe to call as often as you like. */
export async function settleOrder(o: Row): Promise<{ status: string; note?: string }> {
  const f = await (o.chain === 'solana' ? findSol(o) : findEvm(o));
  if (f.state === 'wait') return { status: 'seen' };
  const made = new Date(o.created_at).getTime();
  if (f.state === 'bad' || f.at < made - 60_000) {
    const note = f.state === 'bad' ? f.why : 'That payment is older than this request.';
    // The transaction is let go, so a right one can still be sent in.
    await q(`update orders set status = 'open', tx = null, note = $2 where id = $1 and status = 'seen'`, [o.id, note]);
    return { status: 'open', note };
  }
  // Paid long after the price ran out: it counts for what it was worth, never for more than was asked.
  let micros = Number(o.usd_micros);
  if (f.at > new Date(o.expires_at).getTime() + 600_000) micros = Math.min(micros, Math.floor((Number(o.units) / 10 ** COINS[o.coin as Coin].decimals[o.chain as ChainId]!) * (await priceOf(o.coin)) * 1e6));
  const done = await tx(async (t) => {
    const [mine] = await t(`update orders set status = 'paid', note = null, paid_at = now() where id = $1 and status = 'seen' returning id`, [o.id]);
    if (mine) await addMoney(t, o.user_id, micros, `Added with ${o.coin}`, `pay:${o.chain}:${o.tx}`);
    return !!mine;
  });
  if (done) await notify(o.user_id, `$${(micros / 1e6).toFixed(2)} is on your balance.`);
  return { status: 'paid' };
}

/** The wallet, or the user, says which transaction paid. */
export async function sentOrder(userId: string, id: string, hash: string) {
  const [o] = await q('select * from orders where id = $1 and user_id = $2', [id, userId]);
  if (!o) throw new Say('That payment is gone. Start again.', 404);
  if (o.status === 'paid') return { status: 'paid' };
  hash = hash.replace(/^https?:\/\/\S*\/tx\//, '').replace(/[/?#].*$/, '');
  if (o.chain === 'solana' ? !/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(hash) : !/^0x[0-9a-fA-F]{64}$/.test(hash)) throw new Say('That is not a transaction on ' + CHAINS[o.chain as ChainId].name + '.');
  if (o.chain !== 'solana') hash = hash.toLowerCase();
  if (o.status === 'seen' && o.tx !== hash) throw new Say('We are still checking your payment.');
  const [had] = await q('select user_id from orders where chain = $1 and tx = $2 and id <> $3', [o.chain, hash, id]);
  if (had) throw new Say('That payment was already used.', 409);
  const [r] = await q(`update orders set status = 'seen', tx = $2, note = null, seen_at = now() where id = $1 and status in ('open', 'seen') returning *`, [id, hash]).catch(() => []);
  if (!r) throw new Say('That payment was already used.', 409);
  return settleOrder(r).catch((e) => (alarm('SETTLE', id, e), { status: 'seen' }));
}
export async function orderState(userId: string, id: string) {
  const [o] = await q('select * from orders where id = $1 and user_id = $2', [id, userId]);
  if (!o) throw new Say('That payment is gone. Start again.', 404);
  if (o.status !== 'seen') return { status: o.status, note: o.note };
  return settleOrder(o).catch((e) => (alarm('SETTLE', id, e), { status: 'seen' }));
}
/** The unsigned Solana payment, so the page needs no node of its own. */
export async function solPayment(userId: string, id: string, from: string) {
  const { SystemProgram, Transaction } = await import('@solana/web3.js');
  const [o] = await q(`select * from orders where id = $1 and user_id = $2 and chain = 'solana' and status = 'open'`, [id, userId]);
  if (!o) throw new Say('That payment is gone. Start again.', 404);
  let payer: PublicKey;
  try {
    payer = new PublicKey(from);
  } catch {
    throw new Say('That is not a Solana address.');
  }
  const me = new PublicKey(address('solana'));
  const c = sol();
  const t = new Transaction();
  const mint = COINS[o.coin as Coin].at.solana;
  if (mint) {
    const m = new PublicKey(mint);
    t.add(openAccount(payer, me, m), sendToken(payer, me, m, BigInt(o.units), 6));
  } else t.add(SystemProgram.transfer({ fromPubkey: payer, toPubkey: me, lamports: BigInt(o.units) }));
  t.feePayer = payer;
  t.recentBlockhash = (await c.getLatestBlockhash('confirmed')).blockhash;
  return { tx: t.serialize({ requireAllSignatures: false }).toString('base64') };
}

/** Every minute: payments that were sent but not final yet. */
export async function checkOrders() {
  const r = await q(`select * from orders where status = 'seen' and seen_at > now() - interval '2 days' order by seen_at limit 20`);
  for (const o of r) await settleOrder(o).catch((e) => alarm('SETTLE', o.id, String(e).slice(0, 200)));
  await q(`delete from orders where status = 'open' and expires_at < now() - interval '1 day'`);
}
