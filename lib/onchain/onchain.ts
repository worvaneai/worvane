import { PublicKey } from '@solana/web3.js';
import { formatUnits, getAddress } from 'viem';
import type { Seen, Watch } from '../../worker/monitor';
import { erc20, evm, sol } from '../money/chain';
import { CHAINS, COINS, type ChainId } from '../money/coins';
import type { PlaceId } from './chains';
import type { Guard } from './guard';
import { money, short } from './verdict';

export { money, short };

/** A coin's price, a wallet, or the safety of a token to watch. All are read from exchanges and networks, without a model, so they can be looked at often. */
export interface Quick extends Watch {
  kind: 'coin' | 'wallet' | 'token';
  /** ETH, a token's address or a wallet's address. */
  id: string;
  /** For a token by its address: the network that DEX Screener found it on. */
  net?: string;
  name: string;
}
export interface QuickSeen extends Seen {
  /** The price at the last alert. A move is counted from here. */
  base?: number;
  snap?: Snap;
  guard?: Guard;
}
type Snap = Partial<Record<ChainId, { n: string; at: Record<string, string> }>>;
export const QUICK_MIN = { coin: 5, wallet: 10, token: 5 } as const;

const NAMES: Record<string, string> = { bitcoin: 'BTC', ethereum: 'ETH', ether: 'ETH', solana: 'SOL', dogecoin: 'DOGE', ripple: 'XRP', cardano: 'ADA', avalanche: 'AVAX', chainlink: 'LINK', litecoin: 'LTC', polkadot: 'DOT', uniswap: 'UNI', aave: 'AAVE', hyperliquid: 'HYPE' };
const KNOWN = [...new Set([...Object.values(NAMES), 'BCH', 'NEAR', 'ATOM', 'ARB', 'OP', 'SUI', 'APT', 'PEPE', 'SHIB', 'BONK', 'WIF', 'TAO', 'ONDO', 'ENA', 'JUP', 'TIA', 'INJ', 'FIL', 'XLM', 'HBAR', 'ETC'])];
const isSol = (s: string) => {
  try {
    return new PublicKey(s).toBytes().length === 32;
  } catch {
    return false;
  }
};
/** Finds a coin or an address in a request. A web page in the request goes first. */
export function findCoin(ask: string): { address: string } | { coin: string } | undefined {
  if (/https?:\/\/|\bwww\.|\b[a-z0-9-]+\.[a-z]{2,}(\/|\b)/i.test(ask)) return;
  const address = ask.match(/\b0x[0-9a-fA-F]{40}\b/)?.[0] ?? ask.match(/\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g)?.find(isSol);
  if (address) return { address: address.startsWith('0x') ? getAddress(address.toLowerCase()) : address };
  const tag = ask.match(/\$([A-Za-z]{2,10})\b/)?.[1].toUpperCase();
  if (tag) return { coin: tag };
  const word = ask.match(new RegExp(`\\b(${KNOWN.join('|')})\\b`))?.[1] ?? NAMES[ask.toLowerCase().match(new RegExp(`\\b(${Object.keys(NAMES).join('|')})\\b`))?.[1] ?? ''] ?? ask.match(/\b(btc|eth|sol|xrp|doge)\b/i)?.[1].toUpperCase();
  return word ? { coin: word } : undefined;
}

const get = async (u: string) => {
  const r = await fetch(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`The price service answered ${r.status}.`);
  return r.json() as any;
};
const kept = new Map<string, { usd: number; at: number }>();
export const forget = () => kept.clear();
/** Many people watch the same coin, so one answer serves them all for half a minute. */
async function price(id: string, net?: string): Promise<number> {
  const key = (net ?? '') + id;
  const k = kept.get(key);
  if (k && Date.now() - k.at < 30_000) return k.usd;
  const usd = net ? (await best(id, net))?.usd : await get(`https://api.coinbase.com/v2/prices/${id}-USD/spot`).then((r) => Number(r.data.amount), () => get(`https://api.kraken.com/0/public/Ticker?pair=${id}USD`).then((r) => Number(Object.values<any>(r.result)[0].c[0])).catch(() => 0));
  if (!usd || !(usd > 0)) throw new Error(`There is no price for ${net ? 'this token' : id} right now.`);
  kept.set(key, { usd, at: Date.now() });
  if (kept.size > 2000) kept.clear();
  return usd;
}
/** The deepest market of a token on one network. */
async function best(address: string, net: string) {
  const pairs: any[] = await get(`https://api.dexscreener.com/tokens/v1/${net}/${address}`);
  const p = (Array.isArray(pairs) ? pairs : []).filter((x) => x.baseToken?.address?.toLowerCase() === address.toLowerCase() && Number(x.priceUsd) > 0).sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
  return p && { usd: Number(p.priceUsd), name: String(p.baseToken.symbol ?? 'Token').slice(0, 20), url: `https://dexscreener.com/${net}/${address}` };
}
/** Tokens by address come from DEX Screener, whose terms allow this use. The owner can switch it off. */
export const tokensOpen = () => process.env.TOKEN_PRICES !== 'off';
export async function findToken(address: string) {
  if (!tokensOpen()) return;
  for (const net of address.startsWith('0x') ? ['robinhood', 'base', 'ethereum', 'arbitrum', 'bsc'] : ['solana']) {
    const p = await best(address, net).catch(() => undefined);
    if (p) return { ...p, net };
  }
}

type Look = { status: 'first' | 'same' | 'changed' | 'failed'; alert: boolean; message: string; seen?: QuickSeen };
const seenAt = (value: string, met: boolean, x: Partial<QuickSeen>): QuickSeen => ({ value, page: '', met, at: new Date().toISOString(), ...x });

export async function lookQuick(w: Quick, last?: QuickSeen): Promise<Look> {
  try {
    return await (w.kind === 'token' ? token(w, last) : w.kind === 'coin' ? coin(w, last) : wallet(w, last));
  } catch (e) {
    return { status: 'failed', alert: false, message: String((e as Error).message ?? e).slice(0, 200), seen: last };
  }
}

async function coin(w: Quick, last?: QuickSeen): Promise<Look> {
  const p = await price(w.id, w.net);
  const now = money(p);
  const limit = w.number ?? 5;
  if (w.rule === 'below' || w.rule === 'above') {
    const met = w.rule === 'below' ? p < limit : p > limit;
    const seen = seenAt(now, met, {});
    if (!last) return { status: 'first', alert: met, message: met ? `Already true: ${w.name} is ${now}, ${w.rule} ${money(limit)}.` : `Watching ${w.name}. It is ${now} now. You hear from me when it is ${w.rule} ${money(limit)}.`, seen };
    return { status: now === last.value ? 'same' : 'changed', alert: met && !last.met, message: `${w.name} is ${now}, ${w.rule} ${money(limit)}.`, seen };
  }
  if (!last?.base) return { status: 'first', alert: false, message: `Watching ${w.name}. It is ${now} now. You hear from me each time it moves ${limit}%.`, seen: seenAt(now, false, { base: p }) };
  const move = (p / last.base - 1) * 100;
  const alert = Math.abs(move) >= limit;
  return { status: now === last.value ? 'same' : 'changed', alert, message: `${w.name} is ${now}, ${move > 0 ? 'up' : 'down'} ${Math.abs(move).toFixed(1)}% from ${money(last.base)}.`, seen: seenAt(now, alert, { base: alert ? p : last.base }) };
}

const amount = (units: string, decimals: number) => Number(formatUnits(BigInt(units), decimals));
const nice = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: n >= 100 ? 0 : n >= 1 ? 3 : 6 });
/** What a wallet holds and how often it was used, per network. A network that does not answer keeps its last numbers. */
async function snap(id: string, last?: Snap): Promise<Snap> {
  if (!id.startsWith('0x')) {
    const key = new PublicKey(id);
    const [n, sigs] = await Promise.all([sol().getBalance(key), sol().getSignaturesForAddress(key, { limit: 1 })]);
    return { solana: { n: sigs[0]?.signature ?? '', at: { SOL: String(n) } } };
  }
  const a = id as `0x${string}`;
  const out: Snap = {};
  let got = 0;
  await Promise.all((['base', 'ethereum', 'arbitrum', 'robinhood'] as const).map(async (c) => {
    try {
      const net = evm(c);
      const coins = (['USDC', 'USDT', 'USDG'] as const).filter((k) => COINS[k].at[c]);
      const [n, eth, ...rest] = await Promise.all([net.getTransactionCount({ address: a }), net.getBalance({ address: a }), ...coins.map((k) => net.readContract({ address: COINS[k].at[c] as `0x${string}`, abi: erc20, functionName: 'balanceOf', args: [a] }))]);
      out[c] = { n: String(n), at: Object.fromEntries([['ETH', String(eth)], ...coins.map((k, i) => [k, String(rest[i])])]) };
      got++;
    } catch {
      if (last?.[c]) out[c] = last[c];
    }
  }));
  if (!got) throw new Error('The networks did not answer.');
  return out;
}
const decimalsOf = (k: string, c: ChainId) => COINS[k as keyof typeof COINS].decimals[c]!;
function holds(s: Snap) {
  const sum: Record<string, number> = {};
  for (const [c, v] of Object.entries(s) as [ChainId, NonNullable<Snap[ChainId]>][]) for (const [k, u] of Object.entries(v.at)) sum[k] = (sum[k] ?? 0) + amount(u, decimalsOf(k, c));
  return Object.entries(sum).filter(([k, n]) => n > 0 || k === 'ETH' || k === 'SOL').map(([k, n]) => `${nice(n)} ${k}`).join(', ');
}
async function wallet(w: Quick, last?: QuickSeen): Promise<Look> {
  const now = await snap(w.id, last?.snap);
  const value = holds(now);
  if (!last?.snap) return { status: 'first', alert: false, message: `Watching ${w.name}. It holds ${value}. You hear from me when it sends a transaction or ${w.id.startsWith('0x') ? 'its ETH, USDC, USDT or USDG change on Base, Ethereum, Arbitrum or Robinhood Chain' : 'its SOL changes'}.`, seen: seenAt(value, false, { snap: now }) };
  const news: string[] = [];
  for (const [c, v] of Object.entries(now) as [ChainId, NonNullable<Snap[ChainId]>][]) {
    const was = last.snap[c];
    if (!was) continue;
    const moved = Object.entries(v.at).filter(([k, u]) => was.at[k] !== undefined && was.at[k] !== u).map(([k, u]) => `${nice(amount(was.at[k], decimalsOf(k, c)))} ${k} before, ${nice(amount(u, decimalsOf(k, c)))} now`);
    const used = v.n !== was.n;
    if (used || moved.length) news.push(`${CHAINS[c].name}: ${[used && (c === 'solana' ? 'a new transaction' : `${Number(v.n) - Number(was.n)} sent`), ...moved].filter(Boolean).join(', ')}`);
  }
  return { status: news.length ? 'changed' : 'same', alert: !!news.length, message: news.length ? `${w.name} moved. ${news.join('. ')}.` : `No change: ${value}`, seen: seenAt(value, !!news.length, { snap: { ...last.snap, ...now } }) };
}

/** Its pools, large wallets, supply and code. */
async function token(w: Quick, last?: QuickSeen): Promise<Look> {
  // guard.ts builds on this file, so it is loaded when it is needed.
  const r = await (await import('./guard')).lookGuard(w.id, w.net as PlaceId, w.name, last?.guard);
  const seen = seenAt(r.value, r.news.length > 0, { guard: r.guard });
  return r.first ? { status: 'first', alert: false, message: r.hello, seen } : { status: r.news.length ? 'changed' : 'same', alert: r.news.length > 0, message: r.news.length ? `${w.name}: ${r.news.join('\n')}` : `No change: ${r.value}`, seen };
}

/** Where people look a watched thing up. */
export const linkOf = (id: string, kind: 'coin' | 'wallet') => (kind === 'coin' ? '' : id.startsWith('0x') ? `https://blockscan.com/address/${id}` : `https://solscan.io/account/${id}`);
