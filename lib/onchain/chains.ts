import { tool, type ToolSet } from 'ai';
import { LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { createPublicClient, formatEther, formatUnits, getAddress, http, type Chain, type PublicClient } from 'viem';
import { bsc } from 'viem/chains';
import { z } from 'zod';
import { erc20, evm, sol } from '../money/chain';
import { CHAINS, COINS, type ChainId } from '../money/coins';
import { money } from './onchain';
import { ponsLine, ponsOf } from './pons';

/** The networks Chain Analyst reads. Prices and pools come from DEX Screener, holders and contract checks from GoPlus, balances from the networks themselves. */
interface Place { name: string; dex: string; plus: string; scan: string; coin: string; pay?: ChainId }
export const PLACES = {
  robinhood: { name: 'Robinhood Chain', dex: 'robinhood', plus: '4663', scan: 'https://robinhoodchain.blockscout.com', coin: 'ETH', pay: 'robinhood' },
  base: { name: 'Base', dex: 'base', plus: '8453', scan: 'https://basescan.org', coin: 'ETH', pay: 'base' },
  ethereum: { name: 'Ethereum', dex: 'ethereum', plus: '1', scan: 'https://etherscan.io', coin: 'ETH', pay: 'ethereum' },
  arbitrum: { name: 'Arbitrum', dex: 'arbitrum', plus: '42161', scan: 'https://arbiscan.io', coin: 'ETH', pay: 'arbitrum' },
  bnb: { name: 'BNB Chain', dex: 'bsc', plus: '56', scan: 'https://bscscan.com', coin: 'BNB' },
  solana: { name: 'Solana', dex: 'solana', plus: 'solana', scan: 'https://solscan.io', coin: 'SOL', pay: 'solana' },
} satisfies Record<string, Place>;
export type PlaceId = keyof typeof PLACES;
export const IDS = Object.keys(PLACES) as PlaceId[];
const EVMS = IDS.filter((x) => x !== 'solana');
export const place = (id: PlaceId): Place => PLACES[id];
export const node = (id: PlaceId): PublicClient => (id === 'bnb' ? createPublicClient({ chain: bsc as Chain, transport: http(process.env.RPC_BNB ?? 'https://bsc-rpc.publicnode.com', { timeout: 12_000, retryCount: 1 }) }) as PublicClient : evm(id as ChainId));

export const get = async (u: string, headers: Record<string, string> = {}) => {
  const r = await fetch(u, { headers: { accept: 'application/json', ...headers }, signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error(`${new URL(u).host} answered ${r.status}.`);
  return r.json() as any;
};
const usd = (n: unknown) => (Number(n) > 0 ? money(Number(n)) : 'unknown');
const share = (n: unknown) => (Number(n) === 0 ? '0%' : `${(Number(n) * 100).toFixed(Number(n) < .001 ? 3 : 1)}%`);
const many = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: n >= 100 ? 0 : n >= 1 ? 2 : 6 });
const ago = (ms: number) => { const h = (Date.now() - ms) / 3_600_000; return h < 48 ? `${Math.max(1, Math.round(h))} hours` : `${Math.round(h / 24)} days`; };
export const isEvm = (s: string) => /^0x[0-9a-fA-F]{40}$/.test(s);
export const isSol = (s: string) => { try { return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s) && new PublicKey(s).toBytes().length === 32; } catch { return false; } };
/** A name or a ticker is written by whoever made the token. */
export const word = (s: unknown) => String(s ?? '').replace(/[^\p{L}\p{N} $._()&'-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'unnamed';

export const DEAD = /^0x0{36,}(dead|0{4})$|^1nc1nerator1{11,}/i;
const live = (r: PromiseSettledResult<any>) => (r.status === 'fulfilled' ? r.value : undefined);

/**
 * How much of a market is real. Some copies show hundreds of millions in a pool that nobody trades in, so what is in the
 * pools counts only as far as the trades of a day bear it out.
 */
export const real = (list: any[]) => { const sum = (f: (x: any) => unknown) => list.reduce((n, x) => n + (Number(f(x)) || 0), 0); return Math.min(sum((x) => x.liquidity?.usd), sum((x) => x.volume?.h24) * 20, sum((x) => (x.txns?.h24?.buys ?? 0) + (x.txns?.h24?.sells ?? 0)) * 500); };

export async function pools(address: string, only?: PlaceId): Promise<{ at: PlaceId; list: any[] } | undefined> {
  const where = only ? [only] : isEvm(address) ? EVMS : (['solana'] as PlaceId[]);
  const all = await Promise.allSettled(where.map(async (at) => ({ at, list: ((await get(`https://api.dexscreener.com/token-pairs/v1/${place(at).dex}/${address}`)) as any[]).filter((p) => p.baseToken?.address?.toLowerCase() === address.toLowerCase()) })));
  const found = all.map(live).filter((x) => x?.list.length);
  // The same address can be a token on two networks. The one with the deeper market is meant.
  const deep = (x: any) => x.list.reduce((n: number, p: any) => n + (p.liquidity?.usd ?? 0), 0);
  return found.sort((a, b) => deep(b) - deep(a))[0];
}

export const yes = (v: unknown) => v === '1' || v === 1;
/** GoPlus answers in flags. These are the ones that can cost a holder money, in words. */
export function flags(g: any): string[] {
  const l: string[] = [];
  const say = (on: unknown, t: string) => on && l.push(t);
  say(yes(g.is_honeypot), 'WARNING: buyers cannot sell it (honeypot)');
  say(yes(g.cannot_sell_all), 'WARNING: holders cannot sell everything at once');
  say(yes(g.cannot_buy), 'It cannot be bought right now');
  say(Number(g.buy_tax) > 0, `Tax on buying: ${share(g.buy_tax)}`);
  say(Number(g.sell_tax) > 0, `Tax on selling: ${share(g.sell_tax)}`);
  say(yes(g.slippage_modifiable), 'The owner can change the tax');
  say(yes(g.is_mintable), 'New tokens can still be made');
  say(yes(g.transfer_pausable), 'The owner can stop all transfers');
  say(yes(g.is_blacklisted), 'The owner can block addresses');
  say(yes(g.owner_change_balance), 'WARNING: the owner can change balances');
  say(yes(g.hidden_owner), 'WARNING: it has a hidden owner');
  say(yes(g.can_take_back_ownership), 'WARNING: given-up ownership can be taken back');
  say(yes(g.selfdestruct), 'WARNING: the contract can delete itself');
  say(yes(g.is_proxy), 'The code can be replaced (proxy)');
  say(g.is_open_source === '0', 'WARNING: the code of the contract is not published');
  say(yes(g.honeypot_with_same_creator), 'WARNING: the same maker has made a honeypot before');
  say(yes(g.mintable?.status), 'New tokens can still be made');
  say(yes(g.freezable?.status), 'Accounts can be frozen');
  say(yes(g.balance_mutable_authority?.status), 'WARNING: somebody can change balances');
  say(yes(g.transfer_hook?.length ? 1 : 0), 'A program runs on every transfer');
  return l;
}
function holders(g: any): string[] {
  const list: any[] = g.holders ?? [];
  if (!list.length) return [];
  const own = (h: any) => h.address ?? h.account;
  const dead = list.filter((h) => DEAD.test(own(h)));
  const programs = list.filter((h) => !dead.includes(h) && (yes(h.is_contract) || h.tag));
  const people = list.filter((h) => !dead.includes(h) && !programs.includes(h));
  const blind = list.every((h) => h.is_contract === undefined && !h.tag);
  const sum = (l: any[]) => share(l.reduce((n, h) => n + Number(h.percent), 0));
  return [
    `Holders: ${g.holder_count ? many(Number(g.holder_count)) : 'unknown'}`,
    blind ? `The ${list.length} largest hold ${sum(list)} together. Which of them are pools, exchanges or lockers is not known` : `Among the ${list.length} largest: ${people.length} ordinary wallets with ${sum(people)} together, ${programs.length} contracts with ${sum(programs)} (pools, lockers, vaults or smart wallets)${dead.length ? `, burned ${sum(dead)}` : ''}`,
    ...list.slice(0, 10).map((h) => `- ${own(h)} ${share(h.percent)}${DEAD.test(own(h)) ? ' burned' : programs.includes(h) ? ` contract${h.tag ? `, ${word(h.tag)}` : ''}` : blind ? '' : ' wallet'}${yes(h.is_locked) && !DEAD.test(own(h)) ? ', locked' : ''}`),
  ];
}
/**
 * The positions in the pools that GoPlus lists, and what they are worth. Often it sees only one small pool, and a lock on two
 * thousand dollars says nothing about four million, so its list counts only when it covers half of the liquidity.
 */
export function positions(g: any, pool: number): { list: any[]; safe: number | null; seen: number } {
  const list: any[] = g?.lp_holders ?? [], seen = list.reduce((n, h) => n + (Number(h.value) || 0), 0), priced = list.some((h) => h.value !== undefined);
  if (!list.length || (priced && seen < pool / 2)) return { list, safe: null, seen };
  return { list, seen, safe: list.filter((h) => yes(h.is_locked) || DEAD.test(h.address ?? h.account)).reduce((n, h) => n + Number(h.percent), 0) };
}
function lp(g: any, pool: number): string[] {
  const { list, safe, seen } = positions(g, pool);
  if (!list.length) return ['Who provides the liquidity: not known'];
  if (safe === null) return [`Whether the liquidity is locked: not known. GoPlus lists only positions worth ${usd(seen)} of the ${usd(pool)} in the pools`];
  return [`Liquidity locked or burned, as far as GoPlus can see: ${share(safe)}`, 'Who provides the liquidity. These are shares of the money in the pools, not of the token:', ...list.slice(0, 3).map((h) => `- ${h.address ?? h.account} provides ${share(h.percent)} of the liquidity${yes(h.is_locked) || DEAD.test(h.address ?? h.account) ? ', locked or burned' : yes(h.is_contract) ? ', a contract. It may be a locker or launchpad that GoPlus does not know' : ', not locked'}`)];
}

/** The contract check of GoPlus, or nothing when it does not answer. */
export const secure = (at: PlaceId, address: string): Promise<any> => get(at === 'solana' ? `https://api.gopluslabs.io/api/v1/solana/token_security?contract_addresses=${address}` : `https://api.gopluslabs.io/api/v1/token_security/${place(at).plus}?contract_addresses=${address}`).then((r) => Object.values<any>(r.result ?? {})[0], () => undefined);

/** Everything about one token that can be read without a guess. */
export async function tokenReport(what: string, only?: PlaceId): Promise<string> {
  what = what.trim();
  if (!isEvm(what) && !isSol(what)) return byName(what.replace(/^\$/, ''), only);
  const address = isEvm(what) ? getAddress(what.toLowerCase()) : what;
  const p = await pools(address, only);
  const at = p?.at ?? only ?? (isEvm(address) ? undefined : 'solana');
  if (!at) return `No market was found for ${address} on ${EVMS.map((x) => place(x).name).join(', ')}. It may be a wallet, a token without a pool, or on another network. Ask for it as a wallet, or name the network.`;
  const here = place(at);
  const [g, launch] = await Promise.all([secure(at, address), at === 'robinhood' ? ponsOf(address, (p?.list ?? []).map((x) => String(x.pairAddress))).catch(() => undefined) : undefined]);
  const list = (p?.list ?? []).sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)), top = list[0];
  const all = (f: (x: any) => number) => list.reduce((n, x) => n + (f(x) || 0), 0);
  const born = Math.min(...list.map((x) => x.pairCreatedAt).filter(Boolean));
  const maker = g?.creator_address ?? g?.creators?.[0]?.address;
  const f = g ? flags(g) : [];
  return [
    `Token: ${word(top?.baseToken.name ?? g?.token_name ?? g?.metadata?.name)} (${word(top?.baseToken.symbol ?? g?.token_symbol ?? g?.metadata?.symbol)}) on ${here.name}`,
    `Address: ${address}`, `Read at: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    ...(top ? ['', 'MARKET', `Price: ${usd(top.priceUsd)}`, `Change: ${['h1', 'h6', 'h24'].map((k) => `${k.slice(1)}h ${top.priceChange?.[k] ?? '?'}%`).join(', ')}`, `Market value: ${usd(top.marketCap ?? top.fdv)}${top.fdv && top.fdv !== top.marketCap ? `, with all tokens ${usd(top.fdv)}` : ''}`, `Liquidity: ${usd(all((x) => x.liquidity?.usd))} in ${list.length} ${list.length === 1 ? 'pool' : 'pools'}, the largest ${usd(top.liquidity?.usd)} on ${word(top.dexId)}`, `Traded in 24 hours: ${usd(all((x) => x.volume?.h24))}, ${many(all((x) => x.txns?.h24?.buys))} buys and ${many(all((x) => x.txns?.h24?.sells))} sells`, `First pool: ${Number.isFinite(born) ? `${ago(born)} ago` : 'unknown'}`, ...[...(top.info?.websites ?? []), ...(top.info?.socials ?? [])].slice(0, 4).map((x: any) => `Link given by its makers: ${String(x.url).slice(0, 160)}`)] : ['', 'No market was found.']),
    '', 'CONTRACT', ...(g ? (f.length ? f : ['No warning signs in the contract check']) : ['The contract check did not answer']), ...(launch ? [ponsLine(launch)] : []), ...(g?.owner_address !== undefined ? [`Owner: ${!g.owner_address || DEAD.test(g.owner_address) ? 'given up' : g.owner_address}`] : []), ...(maker ? [`Made by: ${maker}${g?.creator_percent !== undefined ? `, who holds ${share(g.creator_percent)} now` : ''}`] : []),
    ...(g ? ['', 'HOLDERS', ...holders(g), ...lp(g, all((x) => x.liquidity?.usd))] : []),
    '', 'SOURCES', ...(top ? [top.url] : []), `${here.scan}/token/${address}`, ...(g ? [`https://gopluslabs.io/token-security/${here.plus}/${address}`] : []),
  ].join('\n');
}
/** Tokens of a name or a ticker, the one with the most real market first. */
export async function named(name: string, only?: PlaceId) {
  const all: any[] = (await get(`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(name.slice(0, 60))}`)).pairs ?? [];
  const seen = new Map<string, { at: PlaceId; p: any; list: any[] }>();
  for (const p of all) {
    const at = IDS.find((x) => place(x).dex === p.chainId);
    if (!at || (only && at !== only)) continue;
    const k = at + p.baseToken.address, had = seen.get(k);
    if (had) had.list.push(p); else seen.set(k, { at, p, list: [p] });
  }
  const every = [...seen.values()].map((x) => ({ ...x, liq: x.list.reduce((n, p) => n + (p.liquidity?.usd ?? 0), 0), trades: x.list.reduce((n, p) => n + (p.txns?.h24?.buys ?? 0) + (p.txns?.h24?.sells ?? 0), 0), worth: real(x.list) }));
  const exact = every.filter((x) => [x.p.baseToken.symbol, x.p.baseToken.name].some((s) => String(s).toLowerCase() === name.toLowerCase()));
  return (exact.length ? exact : every).sort((a, b) => b.worth - a.worth || b.liq - a.liq);
}
async function byName(name: string, only?: PlaceId): Promise<string> {
  const list = (await named(name, only)).slice(0, 8);
  if (!list.length) return `No token called ${word(name)} was found. Ask for its address.`;
  return [`Tokens called ${word(name)}, the one with the most real trading first. Anyone can copy a name, so the address decides. A large pool with hardly any trades is a common sign of a fake:`, ...list.map((x) => `- ${word(x.p.baseToken.name)} (${word(x.p.baseToken.symbol)}) on ${place(x.at).name}, address ${x.p.baseToken.address}, liquidity ${usd(x.liq)}, ${many(x.trades)} trades in 24 hours, first pool ${x.p.pairCreatedAt ? ago(x.p.pairCreatedAt) + ' ago' : 'unknown'}`), 'Call token again with the address that is meant.'].join('\n');
}

/** Blockscout lists all tokens and moves of a wallet, with a free key. Without one, the known coins are read from the network. */
const scout = (at: PlaceId, path: string) => get(`https://api.blockscout.com/${place(at).plus}/api/v2/${path}`, { authorization: `Bearer ${process.env.BLOCKSCOUT_API_KEY}` });
async function wallet(at: PlaceId, a: `0x${string}`): Promise<string[] | undefined> {
  const c = node(at), here = place(at);
  const coins = (Object.keys(COINS) as (keyof typeof COINS)[]).filter((k) => here.pay && COINS[k].at[here.pay]);
  const [n, own, code, ...rest] = await Promise.all([c.getTransactionCount({ address: a }), c.getBalance({ address: a }), c.getCode({ address: a }), ...coins.map((k) => c.readContract({ address: COINS[k].at[here.pay!] as `0x${string}`, abi: erc20, functionName: 'balanceOf', args: [a] }))]);
  const held = coins.map((k, i) => [k, Number(formatUnits(rest[i] as bigint, COINS[k].decimals[here.pay!]!))] as const).filter(([, v]) => v > 0);
  if (!n && !own && !held.length && (!code || code === '0x')) return;
  const more: string[] = [];
  if (process.env.BLOCKSCOUT_API_KEY && at !== 'base' && at !== 'bnb') {
    const [t, x] = await Promise.allSettled([scout(at, `addresses/${a}/tokens?type=ERC-20`), scout(at, `addresses/${a}/transactions`)]);
    for (const i of (live(t)?.items ?? []).map((i: any) => ({ ...i, v: Number(formatUnits(BigInt(i.value ?? 0), Number(i.token?.decimals ?? 18))) })).sort((p: any, q: any) => q.v * (q.token?.exchange_rate ?? 0) - p.v * (p.token?.exchange_rate ?? 0)).slice(0, 15)) more.push(`- holds ${many(i.v)} ${word(i.token?.symbol)}${i.token?.exchange_rate ? `, worth ${usd(i.v * i.token.exchange_rate)}` : ''} (${i.token?.address_hash ?? i.token?.address})`);
    for (const i of (live(x)?.items ?? []).slice(0, 10)) more.push(`- ${String(i.timestamp).slice(0, 16).replace('T', ' ')} UTC ${i.from?.hash?.toLowerCase() === a.toLowerCase() ? 'sent to' : 'received from'} ${i.from?.hash?.toLowerCase() === a.toLowerCase() ? i.to?.hash ?? 'a new contract' : i.from?.hash}: ${many(Number(formatEther(BigInt(i.value ?? 0))))} ${here.coin}${i.method ? `, ${word(i.method)}` : ''}${i.status === 'error' ? ', failed' : ''}`);
  }
  const kind = !code || code === '0x' ? 'an ordinary wallet' : code.startsWith('0xef0100') ? 'a wallet with smart features' : 'a contract';
  return [`${here.name}: ${kind}, ${many(n)} transactions sent`, `- ${many(Number(formatEther(own)))} ${here.coin}`, ...held.map(([k, v]) => `- ${many(v)} ${k}`), ...more, `- ${here.scan}/address/${a}`];
}
export async function walletReport(address: string, only?: PlaceId): Promise<string> {
  address = address.trim();
  const head = [`Address: ${address}`, `Read at: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`];
  if (isSol(address)) {
    const key = new PublicKey(address), c = sol();
    const prog = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
    const [n, sig, ...acc] = await Promise.all([c.getBalance(key), c.getSignaturesForAddress(key, { limit: 10 }), ...prog.map((p) => c.getParsedTokenAccountsByOwner(key, { programId: new PublicKey(p) }).catch(() => ({ value: [] as any[] })))]);
    const held = (acc as any[]).flatMap((x) => x.value).map((x: any) => x.account.data.parsed.info).filter((i: any) => i.tokenAmount.uiAmount > 0).map((i: any) => ({ mint: i.mint, n: i.tokenAmount.uiAmount }));
    const price = held.length ? new Map(((await get(`https://api.dexscreener.com/tokens/v1/solana/${held.slice(0, 30).map((h: any) => h.mint).join(',')}`).catch(() => [])) as any[]).sort((a, b) => (a.liquidity?.usd ?? 0) - (b.liquidity?.usd ?? 0)).map((p) => [p.baseToken.address, p])) : new Map();
    const rows = held.map((h: any) => ({ ...h, p: price.get(h.mint), v: h.n * Number(price.get(h.mint)?.priceUsd ?? 0) })).sort((a: any, b: any) => b.v - a.v);
    return [...head, `${PLACES.solana.name}: ${held.length} tokens`, `- ${many(n / LAMPORTS_PER_SOL)} SOL`, ...rows.slice(0, 15).map((h: any) => `- ${many(h.n)} ${h.p ? word(h.p.baseToken.symbol) : 'of a token without a market'}${h.v ? `, worth ${usd(h.v)}` : ''} (${h.mint})`), 'Last transactions:', ...(sig as any[]).slice(0, 10).map((s) => `- ${s.blockTime ? new Date(s.blockTime * 1000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'time unknown'}${s.err ? ', failed' : ''} ${s.signature}`), `${PLACES.solana.scan}/account/${address}`].join('\n');
  }
  if (!isEvm(address)) throw new Error('That is not an address. It starts with 0x, or is a Solana address.');
  const a = getAddress(address.toLowerCase()), where = only && only !== 'solana' ? [only] : EVMS;
  const [risk, ...r] = await Promise.allSettled([get(`https://api.gopluslabs.io/api/v1/address_security/${a}`), ...where.map((x) => wallet(x, a))]);
  const bad = Object.entries((live(risk)?.result ?? {}) as Record<string, string>).filter(([k, v]) => v === '1' && k !== 'contract_address').map(([k]) => k.replace(/_/g, ' '));
  const got = r.map((x, i) => (x.status === 'rejected' ? [`${place(where[i]).name}: did not answer`] : x.value)).filter(Boolean) as string[][];
  return [...head, live(risk) ? (bad.length ? `WARNING, reported to GoPlus for: ${bad.join(', ')}` : 'No reports about it at GoPlus') : 'The check for reports did not answer', ...(got.length ? got.flatMap((x) => ['', ...x]) : ['', 'It has never been used on these networks: ' + where.map((x) => place(x).name).join(', ')]), ...(process.env.BLOCKSCOUT_API_KEY ? [] : ['', 'This shows the network coin and USDC, USDT and USDG. For another token, its holders list or the explorer page shows more.'])].join('\n');
}
/** What happened in one transaction. */
export async function txReport(hash: string, only?: PlaceId): Promise<string> {
  hash = hash.trim().replace(/^https?:\/\/\S*\/tx\//, '').replace(/[/?#].*$/, '');
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) throw new Error('That is not a transaction of these networks. For Solana, open solscan.io.');
  for (const at of only && only !== 'solana' ? [only] : EVMS) {
    const c = node(at), r = await c.getTransactionReceipt({ hash: hash as `0x${string}` }).catch(() => null);
    if (!r) continue;
    const [t, b] = await Promise.all([c.getTransaction({ hash: hash as `0x${string}` }), c.getBlock({ blockNumber: r.blockNumber })]);
    const moves = r.logs.filter((l) => l.topics[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef' && l.topics.length === 3).slice(0, 12);
    const abi = [...erc20, { type: 'function', name: 'symbol', stateMutability: 'view', inputs: [], outputs: [{ type: 'string' }] }, { type: 'function', name: 'decimals', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint8' }] }] as const;
    const names = new Map(await Promise.all([...new Set(moves.map((l) => l.address))].map(async (x) => [x, await Promise.all([c.readContract({ address: x, abi, functionName: 'symbol' }).catch(() => 'token'), c.readContract({ address: x, abi, functionName: 'decimals' }).catch(() => 18)])] as const)));
    const who = (s?: string) => '0x' + (s ?? '').slice(26);
    return [`Transaction on ${place(at).name}: ${r.status === 'success' ? 'it went through' : 'it FAILED'}`, `When: ${new Date(Number(b.timestamp) * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC`, `From ${t.from} to ${t.to ?? 'a new contract ' + r.contractAddress}`, `Sent: ${many(Number(formatEther(t.value)))} ${place(at).coin}`, ...moves.map((l) => { const [s, d] = names.get(l.address)!; return `- ${many(Number(formatUnits(BigInt(l.data === '0x' ? 0 : l.data), Number(d))))} ${word(s)} from ${who(l.topics[1])} to ${who(l.topics[2])} (token ${l.address})`; }), `${place(at).scan}/tx/${hash}`].join('\n');
  }
  return 'That transaction was not found on ' + EVMS.map((x) => place(x).name).join(', ') + '.';
}

const net = z.enum(IDS as [PlaceId, ...PlaceId[]]).optional().describe('Only when the user names a network, or an earlier answer showed it.');
export const chainTools = (): ToolSet => ({
  token: tool({ description: `Price, liquidity, age, contract risks, holders and maker of a token on ${IDS.map((x) => place(x).name).join(', ')}. Give its address. With only a name or ticker you get the tokens of that name.`, inputSchema: z.object({ name: z.string().describe('An address, or a name or ticker.'), network: net }), execute: ({ name, network }) => tokenReport(name, network) }),
  wallet: tool({ description: 'What a wallet or contract address holds and does, on all these networks, and whether it was reported.', inputSchema: z.object({ name: z.string().describe('The address.'), network: net }), execute: ({ name, network }) => walletReport(name, network) }),
  transaction: tool({ description: 'What happened in one transaction, by its hash.', inputSchema: z.object({ name: z.string().describe('The hash.'), network: net }), execute: ({ name, network }) => txReport(name, network) }),
});
