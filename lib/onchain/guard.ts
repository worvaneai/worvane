import { PublicKey } from '@solana/web3.js';
import { keccak256, parseAbi, type Hex } from 'viem';
import { sol } from '../money/chain';
import { DEAD, IDS, PLACES, node, pools, type PlaceId } from './chains';
import { tokenFacts } from './facts';
import { money, short } from './onchain';
import { big, pct } from './verdict';

/**
 * A watch over one token: the money in its pools, its largest wallets, how many of it exist and the code behind it.
 * Pools come from DEX Screener. Balances, supply and code come from the network itself, so a look costs nothing and is never old.
 */
export interface Guard {
  /** What the next look is compared with. Each part is counted from the last message about it. */
  pool: number; price: number; list: Big[]; supply: string; code: string; owner: string;
  /** When the list of large wallets was made. */
  listed: string;
}
/** A wallet and its tokens in the smallest unit. */
interface Big { a: string; account?: string; n: string }
export const FALL = 0.3, SOLD = 0.1, WORTH = 0.001, MADE = 0.02;

const abi = parseAbi(['function balanceOf(address) view returns (uint256)', 'function totalSupply() view returns (uint256)', 'function owner() view returns (address)', 'function implementation() view returns (address)']);
const MANY = '0xcA11bde05977b3631167028862bE2a173976CA11';
const SLOT = { code: '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc', old: '0x7050c9e0f4ca769c69bd3a8ef740bc37934f8e2c036e5a723fd8ee048ed3f8c3', beacon: '0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50' } as const;
const atSlot = (v?: Hex) => (v && BigInt(v) ? ('0x' + v.slice(-40)) as Hex : undefined);

/** Whether a request is about the safety of a token, not its price. */
export const wantsGuard = (ask: string) => /\b(liquidity|holders?|whales?|rug(ged|s|pulls?)?|contracts?|code|guard|new tokens)\b/i.test(ask) && !/\bwallet 0x/i.test(ask);
export const placeIn = (ask: string): PlaceId | undefined => IDS.find((x) => new RegExp(`\\b${PLACES[x].name.replace(' Chain', '')}\\b`, 'i').test(ask));

interface Now { supply?: string; code?: string; owner?: string; n: (string | undefined)[] }
/** What the network says now. A part that does not answer is left out, and the last answer stays. */
async function onNetwork(at: PlaceId, address: string, list: Big[]): Promise<Now> {
  if (at === 'solana') {
    const c = sol();
    const [supply, held] = await Promise.all([
      c.getTokenSupply(new PublicKey(address)).then((r) => r.value.amount, () => undefined),
      list.length ? c.getMultipleParsedAccounts(list.map((h) => new PublicKey(h.account ?? h.a))).then((r) => r.value.map((v) => (v ? ((v.data as any)?.parsed?.info?.tokenAmount?.amount as string | undefined) : '0')), () => []) : [],
    ]);
    return { supply, n: list.map((_, i) => held[i]) };
  }
  const c = node(at), token = address as Hex;
  const [all, code, impl, old, beacon] = await Promise.all([
    c.multicall({ multicallAddress: MANY, allowFailure: true, contracts: [{ address: token, abi, functionName: 'totalSupply' }, { address: token, abi, functionName: 'owner' }, ...list.map((h) => ({ address: token, abi, functionName: 'balanceOf', args: [h.a as Hex] }) as const)] as any }).catch(() => []) as Promise<{ status: string; result?: unknown }[]>,
    c.getCode({ address: token }).then((v) => keccak256(v ?? '0x').slice(0, 18), () => undefined),
    c.getStorageAt({ address: token, slot: SLOT.code }).then(atSlot, () => null),
    c.getStorageAt({ address: token, slot: SLOT.old }).then(atSlot, () => null),
    c.getStorageAt({ address: token, slot: SLOT.beacon }).then(atSlot, () => null),
  ]);
  // Behind a beacon, the code is where the beacon points.
  const far = beacon ? await c.readContract({ address: beacon, abi, functionName: 'implementation' }).then(String, () => null) : undefined;
  const got = (i: number) => (all[i]?.status === 'success' ? String(all[i].result) : undefined);
  return { supply: got(0), owner: got(1), code: code && impl !== null && old !== null && beacon !== null && far !== null ? [code, far ?? impl ?? old].filter(Boolean).join(' ').toLowerCase() : undefined, n: list.map((_, i) => got(i + 2)) };
}

const share = (part: bigint, all: bigint) => (all > 0n ? Number((part * 1_000_000n) / all) / 1e6 : 0);
/** The wallets worth watching: the largest ones that are nobody's pool, locker or grave. */
async function largest(address: string, at: PlaceId): Promise<{ list: Big[]; name: string } | undefined> {
  const f = await tokenFacts(address, at);
  return f && { name: f.symbol, list: f.holders.filter((h) => h.kind === 'wallet' && h.share >= 0.003).map((h) => ({ a: h.address, ...(h.account && { account: h.account }), n: '0' })) };
}
export interface GuardLook { first: boolean; news: string[]; value: string; hello: string; guard: Guard }

const kept = new Map<string, { at: number; pool: number; price: number }>();
export const forgetPools = () => kept.clear();
async function market(address: string, at: PlaceId) {
  const k = at + address, had = kept.get(k);
  if (had && Date.now() - had.at < 30_000) return had;
  const p = await pools(address, at);
  if (!p) throw new Error('No market was found for this token right now.');
  const top = [...p.list].sort((a, b) => (b.volume?.h24 ?? 0) - (a.volume?.h24 ?? 0))[0];
  const now = { at: Date.now(), pool: p.list.reduce((n, x) => n + (Number(x.liquidity?.usd) || 0), 0), price: Number(top.priceUsd) || 0 };
  if (kept.size > 2000) kept.clear();
  kept.set(k, now);
  return now;
}

export async function lookGuard(address: string, at: PlaceId, name: string, last?: Guard): Promise<GuardLook> {
  const m = await market(address, at);
  // Large wallets change, so the list is made anew once a day. Those already on it keep their count.
  let list = last?.list ?? [], listed = last?.listed ?? '';
  if (!last || Date.now() - new Date(listed).getTime() > 86_400_000) {
    const l = await largest(address, at).catch(() => undefined);
    if (l) { list = l.list.map((h) => list.find((x) => x.a === h.a) ?? h); listed = new Date().toISOString(); }
  }
  const now = await onNetwork(at, address, list);
  const supply = BigInt(now.supply ?? last?.supply ?? '0'), news: string[] = [];
  let pool = m.pool;
  if (last) {
    const fell = last.pool > 0 ? 1 - m.pool / last.pool : 0, moved = last.price > 0 ? (m.price / last.price - 1) * 100 : 0;
    if (fell >= FALL) news.push(`Liquidity fell ${Math.round(fell * 100)}%, from ${big(last.pool)} to ${big(m.pool)}, while the price went ${moved < 0 ? 'down' : 'up'} ${Math.abs(moved).toFixed(0)}%. ${moved > -40 ? 'So a good part of it was taken out, not lost to the price.' : 'Part of that is the lower price itself.'}`);
    else pool = Math.max(last.pool, m.pool);
  }
  const next = list.map((h, i): Big => {
    const n = now.n[i];
    if (n === undefined) return h;
    const was = BigInt(h.n), is = BigInt(n), out = was - is;
    if (last && was > 0n && share(out, was) >= SOLD && share(out, supply) >= WORTH) {
      news.push(`A large wallet, ${short(h.a)}, sold or moved ${pct(share(out, was))} of its ${name}. That is ${pct(share(out, supply))} of all there are. It keeps ${pct(share(is, supply))}.`);
      return { ...h, n };
    }
    return is > was || !last ? { ...h, n } : h;
  });
  if (last) {
    const was = BigInt(last.supply);
    if (now.supply && was > 0n && supply > was && share(supply - was, was) >= MADE) news.push(`New ${name} were made. There are ${pct(share(supply - was, was))} more than before.`);
    if (now.code && last.code && now.code !== last.code) news.push(`The code of its contract was replaced. What was true of it before may not be true now.${now.code.includes(' ') ? ` The new code is at ${now.code.split(' ')[1]}.` : ''}`);
    if (now.owner && last.owner && now.owner.toLowerCase() !== last.owner.toLowerCase()) news.push(DEAD.test(now.owner) ? 'Its owner gave the contract up.' : `The contract has a new owner, ${short(now.owner)}.`);
  }
  const made = last && now.supply && share(supply - BigInt(last.supply), BigInt(last.supply) || 1n) < MADE && supply >= BigInt(last.supply) ? last.supply : String(supply);
  const held = next.reduce((n, h) => n + share(BigInt(h.n), supply), 0);
  return {
    first: !last, news, value: `${big(m.pool)} in its pools, at ${money(m.price)}`,
    hello: `Watching ${name} on ${PLACES[at].name}. ${big(m.pool)} is in its pools${next.length ? `, and its ${next.length === 1 ? 'largest wallet holds' : `${next.length} largest wallets hold`} ${pct(held)}` : ''}. You hear from me when ${[`the liquidity falls by ${FALL * 100}%`, next.length && 'a large wallet moves out a tenth of its tokens', 'new ones are made', at !== 'solana' && 'the contract gets new code or a new owner'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' or $1')}.`,
    guard: { pool, price: last && pool === last.pool ? last.price : m.price, list: next, supply: made, code: now.code ?? last?.code ?? '', owner: now.owner ?? last?.owner ?? '', listed },
  };
}
