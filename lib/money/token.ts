import { encodeFunctionData, getAddress, parseAbi, parseAbiItem, type Hex } from 'viem';
import { alarm } from '../core/alarm';
import { q, tx, type Q } from '../core/db';
import { Say, newId } from '../core/http';
import { CHAIN, token, walletsOf } from '../onchain/burn';
import { address, evm, evmReady, evmWallet } from './chain';
import { CHAINS } from './coins';
import { alone } from './flow';

/**
 * Paying for a task with $WORVANE. People send tokens in from a wallet of their account, and those stay theirs until a task
 * uses them. When the task is done, one part is burned and the rest goes to the treasury, which pays for the AI. When it
 * fails, nothing is burned and the tokens are theirs again. What is not used goes back only to a wallet that sent some.
 */
const ABI = parseAbi(['function burn(uint256)', 'function transfer(address,uint256) returns (bool)']);
const MOVED = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)');
const ZERO = '0x0000000000000000000000000000000000000000', ONE = 10n ** 18n, MIN = 60_000;
const num = async (key: string, d: number) => Number((await q('select value from settings where key = $1', [key]))[0]?.value ?? d);
/** How much of a payment is burned, in percent, and how many dollars of work a day may be paid this way. The owner can change both. */
export const shareOfBurn = () => num('coinshare', 20);
export const capOfDay = () => num('coincap', 10);
export const tokenReady = () => !!token() && evmReady();

/* The price */

/** Reads what the token costs, every five minutes. The deepest pool on Robinhood Chain counts. */
async function tendRate() {
  const [last] = await q(`select 1 from token_rates where at > now() - interval '4 minutes 40 seconds' limit 1`);
  if (last) return;
  const r: any = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${token()}`, { signal: AbortSignal.timeout(10_000) }).then((x) => x.json());
  const p = (r.pairs ?? []).filter((x: any) => x.chainId === 'robinhood' && String(x.baseToken?.address).toLowerCase() === token()!.toLowerCase()).sort((a: any, b: any) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
  const usd = Number(p?.priceUsd), pool = Number(p?.liquidity?.usd);
  if (usd > 0 && pool > 0) await q('insert into token_rates (usd, pool) values ($1, $2) on conflict do nothing', [usd, pool]);
  await q(`delete from token_rates where at < now() - interval '2 days'`);
}
export interface Rate { /** Dollars for one token. */ usd: number; /** Percent of a payment that is burned. */ share: number; /** Micro-dollars of work that tokens may pay for in a day. */ most: number; /** What is left of that. */ left: number }
/**
 * What a token counts for: the lowest price of the last hour, so nobody can push it up for a minute and pay with it.
 * A day's payments stay small beside the pool for the same reason. A sentence instead means that paying is closed.
 */
export async function rateNow(): Promise<Rate | string> {
  if (!tokenReady()) return 'This opens soon.';
  const [r] = await q(`select min(usd)::float8 as usd, min(pool)::float8 as pool, max(at) > now() - interval '15 minutes' as fresh, min(at) < now() - interval '50 minutes' as long from token_rates where at > now() - interval '70 minutes'`);
  if (!r.fresh || !r.long) return 'The price of the token has to be known for an hour first. Pay from your balance in dollars, or try again later.';
  const [d] = await q(`select coalesce(sum(micros), 0)::float8 as n from token_runs where status <> 'back' and at > now() - interval '1 day'`);
  const most = Math.min((await capOfDay()) * 1e6, r.pool * 0.01 * 1e6);
  return { usd: r.usd, share: await shareOfBurn(), most, left: Math.max(0, most - d.n) };
}
/** How many tokens a price in micro-dollars is. Whole ones, unless one token is worth a lot. */
export function unitsFor(micros: number, usd: number): bigint {
  const n = micros / 1e6 / usd;
  return n >= 100 ? BigInt(Math.ceil(n)) * ONE : BigInt(Math.ceil(n * 1e4)) * (ONE / 10_000n);
}
const FULL = 'As much work as the token can pay for in a day is taken. Pay from your balance in dollars, or try again tomorrow.';
export async function mustRate(micros: number): Promise<Rate> {
  const r = await rateNow();
  if (typeof r === 'string') throw new Say(r, 503);
  if (r.left < micros) throw new Say(FULL, 503);
  return r;
}

/* What somebody has with us */

const has = async (t: Q, userId: string) => BigInt((await t('select coalesce(sum(units), 0)::text as n from token_book where user_id = $1', [userId]))[0].n);
const book = (t: Q, userId: string, units: bigint, label: string, ref: string) => t('insert into token_book (user_id, units, label, ref) values ($1, $2, $3, $4) on conflict (ref) do nothing', [userId, units.toString(), label.slice(0, 120), ref]);
/** Tokens as a number to show. */
export const whole = (units: bigint | string) => Number(BigInt(units) / (ONE / 10_000n)) / 10_000;

/** Pays for a run. The rows of the payer and of all payments are locked, so nothing is spent twice and the day's limit holds. */
export async function spendTokens(t: Q, payer: string, micros: number, label: string, runId: string, r: Rate) {
  await t('select id from users where id = $1 for update', [payer]);
  await t('select pg_advisory_xact_lock(727002)');
  const [d] = await t(`select coalesce(sum(micros), 0)::float8 as n from token_runs where status <> 'back' and at > now() - interval '1 day'`);
  if (d.n + micros > r.most) throw new Say(FULL, 503);
  const units = unitsFor(micros, r.usd);
  if ((await has(t, payer)) < units) throw new Say('You do not have enough WORVANE here for this.', 402, 'token');
  await book(t, payer, -units, label, 'run:' + runId);
  await t('insert into token_runs (run_id, payer, units, share, micros) values ($1, $2, $3, $4, $5)', [runId, payer, units.toString(), r.share, micros]);
}
/** Ends the payment of a run. `back` is the part that did not work out, from 0 to 1. Says no when the run was not paid with tokens. */
export async function settleTokens(t: Q, runId: string, back: number, label: string): Promise<boolean> {
  const [r] = await t('select payer, units::text as units, back::text as back, share, burn_out, keep_out from token_runs where run_id = $1 for update', [runId]);
  if (!r) return false;
  // Burned or passed on already.
  if (r.burn_out || r.keep_out) return true;
  const all = BigInt(r.units), had = BigInt(r.back), want = !r.payer ? 0n : back >= 1 ? all : (all * BigInt(Math.round(Math.max(0, back) * 1e6))) / 1_000_000n, ret = want > had ? want : had;
  if (ret > had) await book(t, r.payer, ret - had, `Returned: ${label}`, `back:${runId}:${ret}`);
  const burn = ((all - ret) * BigInt(Math.round(r.share * 100))) / 10_000n;
  await t(`update token_runs set back = $2, burn = $3, status = $4, done_at = now() where run_id = $1`, [runId, ret.toString(), burn.toString(), ret === all ? 'back' : 'spent']);
  return true;
}

/* Tokens that come in */

/** Books what arrived. Tokens from a wallet that no account has wait until one connects it. */
async function assign() {
  for (const r of await q(`select i.ref, i.units::text as units, d.user_id from token_ins i join identities d on d.kind = 'eth' and lower(d.value) = i.wallet where i.user_id is null limit 50`)) await tx(async (t) => {
    const [mine] = await t('update token_ins set user_id = $2 where ref = $1 and user_id is null returning ref', [r.ref, r.user_id]);
    if (mine) await book(t, r.user_id, BigInt(r.units), 'Sent in from your wallet', 'in:' + r.ref);
  });
}
const note = (ref: string, wallet: string, units: bigint) => q('insert into token_ins (ref, wallet, units) values ($1, $2, $3) on conflict do nothing', [ref, wallet.toLowerCase(), units.toString()]);
/** Reads the network for tokens sent to us, from where it stopped the last time. */
async function readIns() {
  const at = token()!, c = evm('robinhood'), me = address('robinhood') as Hex, key = 'coinblock:' + at.toLowerCase();
  const top = (await c.getBlockNumber()) - BigInt(CHAINS.robinhood.blocks), [s] = await q('select value from settings where key = $1', [key]);
  let from = s ? BigInt(s.value) + 1n : top > 9000n ? top - 9000n : 0n;
  for (let i = 0; i < 12 && from <= top; i++) {
    const to = from + 8999n > top ? top : from + 8999n;
    for (const l of await c.getLogs({ address: at, event: MOVED, args: { to: me }, fromBlock: from, toBlock: to })) if (l.args.from !== ZERO && l.args.value) await note(`${l.transactionHash.toLowerCase()}:${l.logIndex}`, l.args.from!, l.args.value);
    await q('insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value', [key, to.toString()]);
    from = to + 1n;
  }
}
/** The wallet, or the user, says which transaction sent tokens. */
export async function sentTokens(userId: string, text: string): Promise<'wait' | 'done'> {
  if (!tokenReady()) throw new Say('This opens soon.', 503);
  const hash = /0x[0-9a-fA-F]{64}/.exec(text)?.[0].toLowerCase() as Hex | undefined;
  if (!hash) throw new Say('That is not a transaction. It starts with 0x and has 66 characters.');
  const c = evm('robinhood'), r = await c.getTransactionReceipt({ hash }).catch((e) => { if (/not be found|not found/i.test(String(e?.message))) return null; throw e; });
  if (!r) return 'wait';
  if (r.status !== 'success') throw new Say('That transaction failed on the network, so nothing was sent.');
  const me = address('robinhood').toLowerCase(), mine = (await walletsOf(userId)).map((w) => w.toLowerCase());
  const logs = r.logs.filter((l) => l.address.toLowerCase() === token()!.toLowerCase() && l.topics.length === 3 && l.topics[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef' && '0x' + l.topics[2]!.slice(26) === me);
  if (!logs.length) throw new Say('That transaction sent no WORVANE to us.');
  if (!logs.some((l) => mine.includes('0x' + l.topics[1]!.slice(26)))) throw new Say('Those tokens came from a wallet that is not on your account. Connect that wallet under Account, and they show here by themselves.');
  if ((await c.getBlockNumber()) - r.blockNumber + 1n < BigInt(CHAINS.robinhood.blocks)) return 'wait';
  for (const l of logs) await note(`${hash}:${l.logIndex}`, '0x' + l.topics[1]!.slice(26), BigInt(l.data));
  await assign();
  return 'done';
}
/** The wallet that unused tokens can go back to: the last one that sent some and still belongs to the account. */
async function wayBack(userId: string, t: Q = q) {
  const mine = (await t(`select lower(value) as w from identities where user_id = $1 and kind = 'eth'`, [userId])).map((r) => r.w);
  return (await t('select wallet from token_ins where user_id = $1 and wallet = any($2::text[]) order by at desc limit 1', [userId, mine]))[0]?.wallet as string | undefined;
}
/** Sends everything unused back to where it came from. */
export async function takeTokens(userId: string) {
  if (!tokenReady()) throw new Say('This opens soon.', 503);
  await tx(async (t) => {
    await t('select id from users where id = $1 for update', [userId]);
    const n = await has(t, userId), to = await wayBack(userId, t);
    if (n <= 0n) throw new Say('There are no unused tokens here.');
    if (!to) throw new Say('Unused tokens go back only to a wallet that sent some. Connect that wallet under Account first.');
    if ((await t(`select 1 from token_outs where user_id = $1 and kind = 'back' and status in ('waiting', 'sent')`, [userId])).length) throw new Say('Some tokens are already on their way back. Wait for them first.');
    const id = newId();
    await book(t, userId, -n, 'Sent back to your wallet', 'out:' + id);
    await t(`insert into token_outs (id, kind, user_id, wallet, units) values ($1, 'back', $2, $3, $4)`, [id, userId, getAddress(to), n.toString()]);
  });
}
/** For the Balance page and the task box. */
export async function tokensOf(userId: string) {
  if (!tokenReady()) return null;
  const [n, r] = await Promise.all([has(q, userId), rateNow()]);
  return { balance: whole(n), ...(typeof r === 'string' ? { shut: r } : { usd: r.usd, share: r.share, left: r.left }) };
}
export async function tokenPage(userId: string) {
  const s = await tokensOf(userId);
  if (!s) throw new Say('This opens soon.', 503);
  const [list, back, wallets, [out]] = await Promise.all([
    q('select id::int as id, units::text as units, label, at from token_book where user_id = $1 order by id desc limit 12', [userId]), wayBack(userId), walletsOf(userId),
    q(`select wallet, status, tx, units::text as units from token_outs where user_id = $1 and kind = 'back' order by at desc limit 1`, [userId]),
  ]);
  return { ...s, share: await shareOfBurn(), list: list.map((x) => ({ ...x, units: whole(x.units) })), back: back ?? null, out: out ? { ...out, units: whole(out.units) } : null, pay: { token: token()!, chainId: CHAIN, address: address('robinhood'), wallets: wallets.map((a) => a.toLowerCase()) } };
}
/** What was burned for work so far, for the public pages. */
export const burnedForWork = async () => whole((await q(`select coalesce(sum(units), 0)::text as n from token_outs where kind = 'burn' and status = 'done'`))[0].n);

/* Tokens that leave our wallet */

const DONE = 10 * MIN;
/** Puts together what is to be burned, once an hour, and what goes to the treasury, once a day. */
async function gather(kind: 'burn' | 'keep', wallet: string, hours: number) {
  const col = kind === 'burn' ? 'burn_out' : 'keep_out', sum = kind === 'burn' ? 'burn' : 'units - back - burn';
  await tx(async (t) => {
    await t('select pg_advisory_xact_lock(727003)');
    if ((await t(`select 1 from token_outs where kind = $1 and (status in ('waiting', 'sent') or at > now() - $2 * interval '1 hour')`, [kind, hours])).length) return;
    const id = newId();
    // A few minutes later than the work, because an answer that changed nothing is paid back right after it.
    const l = await t(`update token_runs set ${col} = $1 where status = 'spent' and ${col} is null and ${sum} > 0 and done_at < now() - $2 * interval '1 millisecond' returning (${sum})::text as n`, [id, DONE]);
    if (l.length) await t('insert into token_outs (id, kind, wallet, units) values ($1, $2, $3, $4)', [id, kind, wallet, l.reduce((n, r) => n + BigInt(r.n), 0n).toString()]);
  });
}
/** Sends one of them, or finds out what became of it. A number of the wallet is written down before anything is sent, so it can only go out once. */
async function push(o: { id: string; kind: string; wallet: string; units: string; nonce: number | null; tx: string | null; old: boolean }) {
  const c = evm('robinhood'), me = address('robinhood') as Hex, units = BigInt(o.units), at = token()!;
  const done = () => q(`update token_outs set status = 'done', done_at = now() where id = $1`, [o.id]);
  const send = async (nonce: number) => {
    const data = o.kind === 'burn' ? encodeFunctionData({ abi: ABI, functionName: 'burn', args: [units] }) : encodeFunctionData({ abi: ABI, functionName: 'transfer', args: [o.wallet as Hex, units] });
    await q(`update token_outs set status = 'sent', nonce = $2, sent_at = now() where id = $1`, [o.id, nonce]);
    const hash = await evmWallet('robinhood').sendTransaction({ to: at, data, nonce } as any);
    await q('update token_outs set tx = $2 where id = $1', [o.id, hash]);
    return hash;
  };
  /** The network says no: what was meant to go out is owed again. */
  const refuse = async () => {
    alarm('TOKEN', `The network refused to ${o.kind === 'burn' ? 'burn' : 'send'} ${whole(units)} WORVANE. The server wallet may hold fewer tokens than it should.`);
    await tx(async (t) => {
      const [mine] = await t(`update token_outs set status = 'failed', done_at = now() where id = $1 and status <> 'failed' returning user_id`, [o.id]), col = o.kind === 'burn' ? 'burn_out' : 'keep_out';
      if (!mine) return;
      if (o.kind !== 'back') await t(`update token_runs set ${col} = null where ${col} = $1`, [o.id]);
      else if (mine.user_id) await book(t, mine.user_id, units, 'Could not be sent back', 'outback:' + o.id);
    });
  };
  const tried = (nonce: number) => send(nonce).catch(async (e) => { if (!/revert/i.test(String(e?.message))) throw e; await refuse(); return null; });
  let hash = o.tx as Hex | null;
  if (o.nonce === null && !(hash = await tried(await c.getTransactionCount({ address: me, blockTag: 'pending' })))) return;
  const r = hash && (await (o.tx ? c.getTransactionReceipt({ hash }) : c.waitForTransactionReceipt({ hash, timeout: 40_000 })).catch(() => null));
  if (r?.status === 'success') return void (await done());
  if (r) return refuse();
  if (!o.old || o.nonce === null) return;
  // Nothing came of it for minutes. Is its number used up?
  if ((await c.getTransactionCount({ address: me })) <= o.nonce) return void (await tried(o.nonce));
  const top = await c.getBlockNumber(), used = new Set((await q('select tx from token_outs where tx is not null and id <> $1', [o.id])).map((x) => x.tx));
  for (let to = top, i = 0; i < 12 && to >= 0n; i++, to -= 9000n) {
    const logs = await c.getLogs({ address: at, event: MOVED, args: { from: me, to: (o.kind === 'burn' ? ZERO : o.wallet) as Hex }, fromBlock: to > 8999n ? to - 8999n : 0n, toBlock: to });
    const hit = logs.find((l) => l.args.value === units && !used.has(l.transactionHash));
    if (hit) { await q('update token_outs set tx = $2 where id = $1', [o.id, hit.transactionHash]); return void (await done()); }
    if (to < 9000n) break;
  }
  // Something else took the number, so this one never went out.
  await q(`update token_outs set status = 'waiting', nonce = null, tx = null where id = $1`, [o.id]);
}
async function sendOuts() {
  await gather('burn', ZERO, 1);
  await gather('keep', getAddress(process.env.TREASURY_EVM!), 24);
  if (!(await q(`select 1 from token_outs where status in ('waiting', 'sent') limit 1`)).length) return;
  await alone(async () => {
    if ((await evm('robinhood').getBalance({ address: address('robinhood') as Hex })) < 2_000_000_000_000n) throw new Error(`The server wallet has no ETH on Robinhood Chain, so tokens wait to be burned or sent back. Send about $1 to ${address('robinhood')}.`);
    for (const o of await q(`select id, kind, wallet, units::text as units, nonce, tx, coalesce(sent_at < now() - interval '5 minutes', false) as old from token_outs where status in ('waiting', 'sent') order by status = 'waiting', kind <> 'back', at limit 4`)) await push(o as never).catch((e) => alarm('TOKEN', o.id, String(e?.message ?? e).slice(0, 200)));
  });
}
/** Every minute. */
export async function tendTokens() {
  if (!tokenReady()) return;
  const all = await Promise.allSettled([tendRate(), readIns().then(assign)]);
  for (const r of all) if (r.status === 'rejected') console.error('TOKEN', String(r.reason).slice(0, 200));
  await sendOuts();
}
/** For the owner's page. */
export async function tokenBooks() {
  if (!tokenReady()) return null;
  const [r, [s], lost] = await Promise.all([rateNow(), q(`select (select coalesce(sum(units), 0) from token_book)::text as owed, (select coalesce(sum(units), 0) from token_outs where kind = 'burn' and status = 'done')::text as burned, (select coalesce(sum(units), 0) from token_outs where kind = 'keep' and status = 'done')::text as kept, (select count(*) from token_runs where status = 'spent')::int as tasks`), q('select count(*)::int as n, coalesce(sum(units), 0)::text as units from token_ins where user_id is null')]);
  return { share: await shareOfBurn(), cap: await capOfDay(), rate: typeof r === 'string' ? r : { usd: r.usd, left: r.left }, owed: whole(s.owed), burned: whole(s.burned), kept: whole(s.kept), tasks: s.tasks as number, lost: { n: lost[0].n as number, units: whole(lost[0].units) } };
}
