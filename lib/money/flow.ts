import { alarm } from '../core/alarm';
import { PublicKey, SystemProgram, Transaction, TransactionInstruction, TransactionMessage, VersionedTransaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { formatUnits, type Hex } from 'viem';
import { tempo } from 'viem/chains';
import { createPublicClient, http } from 'viem';
import { balance as creditLeft } from './credit';
import { address, erc20, evm, evmAccount, evmReady, evmWallet, priceOf, ready, sol, solKey } from './chain';
import { CHAINS, COINS, type ChainId, type Coin } from './coins';
import { q } from '../core/db';
import { Say, newId } from '../core/http';
import { openAccount, sendToken } from './spl';

/**
 * Where the money goes: people pay into the server's wallet. From there the AI credit is kept filled up, and everything
 * above a small float goes to the treasury. The float and the daily limit are the most that a stolen server key could cost.
 */
const num = (k: string, d: number) => (Number.isFinite(Number(process.env[k])) && process.env[k] ? Number(process.env[k]) : d);
const FLOAT = () => num('FLOAT_USD', 15);
const LOW = () => num('CREDIT_LOW_USD', 5);
const BUY = () => Math.max(5, num('CREDIT_BUY_USD', 5));
const DAY = () => num('CREDIT_DAY_USD', 20);
const TEMPO_USDC = '0x20C000000000000000000000b9537d11c60E8b50';
const RELAY = 'https://api.relay.link';
const BASE = 'https://openrouter.ai/api/v1/credits/purchases';

export interface Pot {
  chain: ChainId;
  coin: Coin;
  units: bigint;
  usd: number;
}
async function unitsOf(chain: ChainId, token: string | null): Promise<bigint> {
  const me = address(chain);
  if (chain !== 'solana') return token ? evm(chain).readContract({ address: token as Hex, abi: erc20, functionName: 'balanceOf', args: [me as Hex] }) : evm(chain).getBalance({ address: me as Hex });
  if (!token) return BigInt(await sol().getBalance(new PublicKey(me)));
  const all = await sol().getParsedTokenAccountsByOwner(new PublicKey(me), { mint: new PublicKey(token) });
  return all.value.reduce((n, a) => n + (BigInt(a.account.data.parsed.info.tokenAmount.amount) as bigint), 0n);
}
/** Everything in the server's wallet, in dollars. */
export async function pots(): Promise<Pot[]> {
  const out: Pot[] = [];
  for (const [coin, c] of Object.entries(COINS) as [Coin, (typeof COINS)[Coin]][]) {
    const usd = await priceOf(coin);
    for (const [chain, token] of Object.entries(c.at) as [ChainId, string | null][]) {
      if (!ready(chain)) continue;
      // A network that does not answer is left out this time.
      const units = await unitsOf(chain, token).catch((e) => (console.error('POT', chain, String(e).slice(0, 160)), 0n));
      if (units > 0n) out.push({ chain, coin, units, usd: Number(formatUnits(units, c.decimals[chain]!)) * usd });
    }
  }
  return out;
}

/** Each movement is written down before it is sent, so nothing is sent twice after a crash. */
async function note(kind: 'sweep' | 'bridge' | 'buy', usd: number, what: string) {
  const id = newId();
  await q(`insert into moves (id, kind, usd, what) values ($1, $2, $3, $4)`, [id, kind, usd, what]);
  return {
    id,
    tx: (hash: string) => q('update moves set tx = $2 where id = $1', [id, hash]),
    end: (status: 'done' | 'failed', why?: string) => q('update moves set status = $2, note = $3 where id = $1', [id, status, why?.slice(0, 300) ?? null]),
  };
}

/** Sends one coin from the server's wallet to the treasury. There is no other place it can send to. */
async function toTreasury(p: Pot, units: bigint): Promise<string> {
  const token = COINS[p.coin].at[p.chain];
  if (p.chain === 'solana') {
    const me = solKey();
    const to = new PublicKey(process.env.TREASURY_SOL!);
    const t = new Transaction();
    if (token) {
      const m = new PublicKey(token);
      t.add(openAccount(me.publicKey, to, m), sendToken(me.publicKey, to, m, units, 6));
    } else t.add(SystemProgram.transfer({ fromPubkey: me.publicKey, toPubkey: to, lamports: units }));
    return sendAndConfirmTransaction(sol(), t, [me], { commitment: 'confirmed' });
  }
  const w = evmWallet(p.chain);
  const to = process.env.TREASURY_EVM as Hex;
  const hash = token ? await w.writeContract({ address: token as Hex, abi: erc20, functionName: 'transfer', args: [to, units] }) : await w.sendTransaction({ to, value: units });
  const r = await evm(p.chain).waitForTransactionReceipt({ hash, timeout: 90_000 });
  if (r.status !== 'success') throw new Error('The transfer failed: ' + hash);
  return hash;
}

/** What a transfer needs of the network's own coin, in dollars. */
const FUEL: Record<ChainId, number> = { base: 0.05, robinhood: 0.05, arbitrum: 0.05, ethereum: 3, solana: 0.5 };
const fueled = (all: Pot[], c: ChainId) => all.some((p) => p.chain === c && p.coin === CHAINS[c].native && p.usd >= FUEL[c]);
/** Networks where USDC and the like would lie still, because nothing is there to pay the network's fee with. */
export const dry = (all: Pot[]) => (Object.keys(CHAINS) as ChainId[]).filter((c) => ready(c) && !fueled(all, c));

/** How much of each pot may leave: everything above the float, largest first, with enough of the network's coin left for fees. */
export function plan(all: Pot[], float: number, least = 3): { pot: Pot; units: bigint; usd: number }[] {
  let over = all.reduce((n, p) => n + p.usd, 0) - float;
  const out = [];
  for (const p of [...all].sort((a, b) => b.usd - a.usd)) {
    const fees = COINS[p.coin].at[p.chain] === null ? (p.chain === 'ethereum' ? 4 : 1) : 0;
    if (!fueled(all, p.chain)) continue;
    const usd = Math.min(over, p.usd - fees);
    if (usd < (p.chain === 'ethereum' ? Math.max(least, 15) : least)) continue;
    out.push({ pot: p, units: usd >= p.usd ? p.units : (p.units * BigInt(Math.floor((usd / p.usd) * 1e9))) / 1_000_000_000n, usd });
    over -= usd;
  }
  return out;
}

async function sweep(all: Pot[]) {
  for (const s of plan(all, FLOAT())) {
    const n = await note('sweep', s.usd, `${s.pot.coin} on ${CHAINS[s.pot.chain].name} to the treasury`);
    try {
      await n.tx(await toTreasury(s.pot, s.units));
      await n.end('done');
    } catch (e) {
      alarm('SWEEP', e);
      await n.end('failed', String(e));
    }
  }
}

/* By hand, from the owner's page */

/** What stays on each network for its fees when the owner empties the wallet, in dollars. Receipts are paid from it on Robinhood Chain. */
const STAY: Record<ChainId, number> = { base: 0.1, robinhood: 0.25, arbitrum: 0.1, ethereum: 4, solana: 0.5 };
/** Money in the wallet that is not ours, in dollars: what people paid in and have not used, withdrawals on their way, and payments that may be arriving. */
async function theirs(): Promise<number> {
  const [r] = await q(`select (select coalesce(sum(greatest(0, least(b, p))), 0) from (select sum(micros) as b, coalesce(sum(micros) filter (where ref like 'pay:%' or ref like 'out:%' or ref like 'outback:%'), 0) as p from ledger group by user_id) x)::float8
    + (select coalesce(sum(micros), 0) from payouts where status = 'waiting')::float8 + (select coalesce(sum(usd_micros), 0) from orders where status <> 'paid' and (seen_at is not null or expires_at > now()))::float8 as micros`);
  return r.micros / 1e6;
}
/** What may go to the treasury now: all of it, but for other people's money and a little for fees. */
export function spare(all: Pot[], held: number): { pot: Pot; units: bigint; usd: number }[] {
  const own = (p: Pot) => (COINS[p.coin].at[p.chain] === null ? Math.min(p.usd, STAY[p.chain]) : 0);
  // Fees come out of what stays for them, never out of other people's money.
  let over = all.reduce((n, p) => n + p.usd - own(p), 0) - held;
  const out = [];
  for (const p of [...all].sort((a, b) => b.usd - a.usd)) {
    const usd = Math.min(over, p.usd - own(p));
    if (usd < 0.5 || !fueled(all, p.chain)) continue;
    out.push({ pot: p, units: usd >= p.usd ? p.units : (p.units * BigInt(Math.floor((usd / p.usd) * 1e9))) / 1_000_000_000n, usd });
    over -= usd;
  }
  return out;
}
/** For the button: how much would go, from where, and what stays. */
export async function spareNow(all: Pot[]) {
  const held = await theirs(), list = spare(all, held);
  return { usd: list.reduce((n, x) => n + x.usd, 0), held, list: list.map((x) => ({ coin: x.pot.coin, chain: CHAINS[x.pot.chain].name, usd: x.usd })) };
}
/** Sends it when the owner presses the button. `seen` is the amount that was shown: when it is no longer true, nothing is sent. */
export async function sendSpare(seen: number) {
  const done = await alone(async () => {
    const all = await pots(), list = spare(all, await theirs()), usd = list.reduce((n, x) => n + x.usd, 0), out: { what: string; usd: number; link: string }[] = [];
    if (!list.length) throw new Say('There is nothing to send right now.', 409);
    if (!(Math.abs(usd - seen) <= Math.max(0.25, usd * 0.03))) throw new Say('The amount has changed since you opened this page. Look at the new one and press again.', 409);
    for (const s of list) {
      const what = `${s.pot.coin} on ${CHAINS[s.pot.chain].name}`, n = await note('sweep', s.usd, `${what} to the treasury, sent by hand`);
      try {
        const tx = await toTreasury(s.pot, s.units);
        await n.tx(tx);
        await n.end('done');
        out.push({ what, usd: s.usd, link: CHAINS[s.pot.chain].scan + tx });
      } catch (e) {
        alarm('SWEEP', e);
        await n.end('failed', String(e));
        throw new Say(`${out.length ? `${out.map((x) => x.what).join(' and ')} arrived. ` : ''}${what} did not go through. Look at Movements below before you try again.`, 502);
      }
    }
    return out;
  });
  if (!done) throw new Say('The wallet is sending something else. Try again in a minute.', 409);
  return done;
}

/* Filling up the AI credit */

const onTempo = () => createPublicClient({ chain: tempo, transport: http(process.env.RPC_TEMPO, { timeout: 12_000 }) });
const tempoLeft = async () => Number(formatUnits(await onTempo().readContract({ address: TEMPO_USDC, abi: erc20, functionName: 'balanceOf', args: [evmAccount().address] }), 6));

/** Turns some of the wallet into dollars on Tempo, which is what OpenRouter takes. */
async function bridge(all: Pot[], usd: number) {
  const p = [...all].filter((x) => fueled(all, x.chain) && x.usd > usd * 1.03 + (COINS[x.coin].at[x.chain] !== null ? 0 : x.chain === 'ethereum' ? 6 : 1)).sort((a, b) => Number(a.chain === 'ethereum') - Number(b.chain === 'ethereum') || b.usd - a.usd)[0];
  if (!p) {
    // Too little came in so far: that is no fault. Enough of it that cannot move, for want of a network fee, is one.
    if (all.some((x) => x.usd > usd * 1.03 + 6)) throw new Error(`No pot can send $${usd.toFixed(2)} to buy credit with. The server wallet may lack the network's own coin for the fee.`);
    return;
  }
  const native = COINS[p.coin].at[p.chain] === null;
  const n = await note('bridge', usd, `${p.coin} on ${CHAINS[p.chain].name} to dollars on Tempo`);
  try {
    const key = process.env.RELAY_API_KEY;
    const r = await fetch(`${RELAY}/quote/${key ? 'v3' : 'v2'}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(key && { 'x-api-key': key }) },
      body: JSON.stringify({ user: address(p.chain), recipient: evmAccount().address, originChainId: CHAINS[p.chain].id, destinationChainId: 4217, originCurrency: native ? (p.chain === 'solana' ? '11111111111111111111111111111111' : '0x0000000000000000000000000000000000000000') : COINS[p.coin].at[p.chain], destinationCurrency: TEMPO_USDC, amount: String(Math.ceil(usd * 1e6)), tradeType: 'EXACT_OUTPUT' }),
      signal: AbortSignal.timeout(20_000),
    });
    const quote: any = await r.json();
    if (!r.ok) throw new Error('Relay: ' + JSON.stringify(quote).slice(0, 200));
    // What the quote costs is checked here, whatever it says about itself.
    const cost = Number(quote.details?.currencyIn?.amountUsd);
    if (!(cost > 0) || cost > usd * 1.05 + 0.5) throw new Error(`Relay asks $${cost} for $${usd}.`);
    const most = (p.units * BigInt(Math.ceil(((usd * 1.05 + 0.5) / p.usd) * 1e6))) / 1_000_000n;
    let last = '';
    for (const s of quote.steps ?? []) {
      if (s.kind !== 'transaction') throw new Error('Relay asks for something other than a transaction.');
      for (const d of (s.items ?? [s]).map((i: any) => i.data)) last = p.chain === 'solana' ? await solStep(d) : await evmStep(p, d, most);
    }
    await n.tx(last);
    await n.end('done');
  } catch (e) {
    await n.end('failed', String(e));
    throw e;
  }
}
async function evmStep(p: Pot, d: any, most: bigint) {
  if (Number(d.chainId) !== CHAINS[p.chain].id) throw new Error('Relay answered for another network.');
  const value = BigInt(d.value ?? 0);
  if (value > (COINS[p.coin].at[p.chain] === null ? most : 0n)) throw new Error('Relay asks for more than the quote.');
  // approve(address,uint256) and transfer(address,uint256) on the coin itself: the amount is read and held to the quote.
  const token = COINS[p.coin].at[p.chain];
  if (token && String(d.to).toLowerCase() === token.toLowerCase() && !(/^0x(095ea7b3|a9059cbb)[0-9a-f]{128}$/i.test(d.data) && BigInt('0x' + d.data.slice(-64)) <= most)) throw new Error('Relay asks for more than the quote.');
  const hash = await evmWallet(p.chain).sendTransaction({ to: d.to, data: d.data, value });
  const r = await evm(p.chain).waitForTransactionReceipt({ hash, timeout: 90_000 });
  if (r.status !== 'success') throw new Error('The transfer failed: ' + hash);
  return hash;
}
async function solStep(d: any) {
  const c = sol();
  const me = solKey();
  const tables = (await Promise.all((d.addressLookupTableAddresses ?? []).map((a: string) => c.getAddressLookupTable(new PublicKey(a))))).map((x) => x.value!).filter(Boolean);
  const { blockhash, lastValidBlockHeight } = await c.getLatestBlockhash('confirmed');
  const t = new VersionedTransaction(new TransactionMessage({ payerKey: me.publicKey, recentBlockhash: blockhash, instructions: d.instructions.map((i: any) => new TransactionInstruction({ programId: new PublicKey(i.programId), keys: i.keys.map((k: any) => ({ ...k, pubkey: new PublicKey(k.pubkey) })), data: Buffer.from(i.data, 'hex') })) }).compileToV0Message(tables));
  t.sign([me]);
  const sig = await c.sendTransaction(t);
  const r = await c.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, 'confirmed');
  if (r.value.err) throw new Error('The transfer failed: ' + sig);
  return sig;
}

async function buy(key: string, usd: number) {
  const { Mppx, tempo: method } = await import('mppx/client');
  const n = await note('buy', usd, `$${usd} of AI credit at OpenRouter`);
  const init = { method: 'POST', headers: { 'x-api-key': key, 'idempotency-key': n.id, 'content-type': 'application/json' }, body: JSON.stringify({ credit_amount_usd: usd.toFixed(2) }) };
  const pay = Mppx.create({ polyfill: false, methods: [method({ account: evmAccount(), autoSwap: false })], orderChallenges: (all) => all.filter((c) => String((c.challenge.request as any).currency).toLowerCase() === TEMPO_USDC.toLowerCase()) });
  let paid = false;
  try {
    const first = await pay.rawFetch(BASE, init);
    if (first.status !== 402) throw new Error(`OpenRouter answered ${first.status}.`);
    const p = await pay.preparePayment(first, { request: init });
    const ask: any = p.challenge.request;
    const total = Number(ask.amount) / 1e6;
    if (String(ask.currency).toLowerCase() !== TEMPO_USDC.toLowerCase() || !(total > 0) || total > usd * 1.1) throw new Error(`OpenRouter asks ${total} of ${ask.currency} for $${usd}.`);
    const credential = await p.createCredential();
    paid = true;
    const r = await pay.rawFetch(BASE, p.setCredential(init, credential));
    const b: any = await r.json().catch(() => ({}));
    if (b.data?.id) await n.tx(b.data.id);
    if (r.status !== 202 && !r.ok) throw new Error(`OpenRouter answered ${r.status}: ${String(b.error?.message ?? '').slice(0, 200)}`);
  } catch (e) {
    // After the payment was signed it may have gone through, so it stays open and is looked up later.
    if (!paid) await n.end('failed', String(e));
    else await q('update moves set note = $2 where id = $1', [n.id, String(e).slice(0, 300)]);
    throw e;
  }
}
/** Closes purchases that OpenRouter has credited or refused. */
async function followUp(key: string) {
  for (const m of await q(`select id, tx, at from moves where kind = 'buy' and status = 'sent'`)) {
    const s = m.tx ? await fetch(`${BASE}/${encodeURIComponent(m.tx)}`, { headers: { 'x-api-key': key }, signal: AbortSignal.timeout(15_000) }).then((r) => r.json() as any).then((b) => b.data?.status, () => undefined) : undefined;
    if (s === 'credited' || s === 'failed') await q('update moves set status = $2 where id = $1', [m.id, s === 'credited' ? 'done' : 'failed']);
  }
}

/** Runs something that sends from the server's wallet. One at a time, on one server, so that no two use the same number. */
export async function alone<T>(fn: () => Promise<T>): Promise<T | undefined> {
  const [mine] = await q(`insert into settings (key, value) values ('flow', now()::text) on conflict (key) do update set value = excluded.value where settings.value::timestamptz < now() - interval '6 minutes' returning key`);
  if (!mine) return;
  try {
    return await fn();
  } finally {
    await q(`update settings set value = (now() - interval '1 hour')::text where key = 'flow'`);
  }
}
/** Once a minute: fill up the credit, then pass the rest on. */
export async function flow() {
  if (!evmReady()) return;
  await alone(async () => {
    // A movement that broke off halfway is never repeated by itself.
    await q(`update moves set status = 'failed', note = 'Broke off. Look it up before sending again.' where status = 'sent' and kind <> 'buy' and at < now() - interval '15 minutes'`);
    const all = await pots();
    const key = process.env.OPENROUTER_MANAGEMENT_KEY;
    if (key) {
      await followUp(key);
      const left = await creditLeft(key);
      if (left !== undefined) {
        await q(`insert into settings (key, value) values ('credit', $1) on conflict (key) do update set value = excluded.value`, [JSON.stringify({ left, at: Date.now() })]);
        if (left < 1) void alarm('AI CREDIT', `Only $${left.toFixed(2)} of AI credit is left at OpenRouter. When it is used up, new tasks are refused until there is more.`);
      }
      const [d] = await q(`select coalesce(sum(usd) filter (where kind = 'buy' and status <> 'failed'), 0)::float8 as bought, count(*) filter (where kind = 'buy' and status = 'sent')::int as open, count(*) filter (where status = 'failed' and kind <> 'sweep')::int as broke, coalesce(max(at) filter (where kind = 'bridge' and status = 'done') > now() - interval '10 minutes', false) as coming from moves where at > now() - interval '1 day'`);
      if (left !== undefined && left < LOW() && !d.open && d.bought + BUY() <= DAY() && d.broke < 3) {
        const need = BUY() * 1.1;
        try {
          if ((await tempoLeft()) >= need) await buy(key, BUY());
          else if (!d.coming) await bridge(all, need);
          return;
        } catch (e) {
          alarm('CREDIT', e);
        }
      }
    }
    await sweep(await pots());
  });
}
/** For the owner's page. */
export const moves = () => q('select id, kind, usd, what, status, tx, note, at from moves order by at desc limit 60');
