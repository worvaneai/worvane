import { PublicKey, SystemProgram } from '@solana/web3.js';
import { getAddress } from 'viem';
import { q } from '../core/db';
import { Say, limit } from '../core/http';
import { DEAD, flags, isEvm, isSol, named, place, pools, positions, real, secure, word, yes, type PlaceId } from './chains';
import { sol } from '../money/chain';
import { ponsOf, type Launch } from './pons';

/** What anyone can read about a token, in numbers. The free check, its picture and the watch over a token all start from this. */
export interface Holder { address: string; /** Solana keeps a wallet's tokens in an account of their own. */ account?: string; share: number; kind: 'wallet' | 'contract' | 'burned'; tag?: string; locked?: boolean }
export interface Twin { address: string; at: PlaceId; symbol: string; pool: number; worth: number }
export interface Facts {
  at: PlaceId; net: string; address: string; name: string; symbol: string; read: string;
  /** Dollars. */
  price: number; value: number; pool: number; volume: number; worth: number;
  /** Percent in 24 hours. */
  day: number | null; pools: number; buys: number; sells: number; born: number | null;
  /** Whether the contract check answered. */
  checked: boolean; risks: string[]; owner: string | null; maker: { address: string; share: number } | null;
  count: number; holders: Holder[]; /** The source does not say which holders are contracts. */ blind: boolean;
  /** The part of the liquidity that is locked or burned, when it is known. */
  safe: number | null; /** What the launchpad takes from a trade. */ launch?: Launch; twins: Twin[]; market: string; scan: string;
  /** The site and the accounts that its makers gave. */
  links: string[];
}

const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
/** An address as we write it, or nothing. */
export const tidy = (s: string) => { const a = s.trim().replace(/^https?:\/\/\S*?((?:0x[0-9a-fA-F]{40})|[1-9A-HJ-NP-Za-km-z]{32,44})(?:[/?#].*)?$/, '$1'); return isEvm(a) ? getAddress(a.toLowerCase()) : isSol(a) ? a : undefined; };

/** Accounts that hold the tokens of pools for everyone, and look like a wallet because they keep no data. */
const VAULTS = new Set(['5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1', 'GpMZbSM2GgvTKHJirzeGfMFoaZ8UR2X7F4v8vHTvxFbL', 'HLnpSz9h2S4hiLQ43rnSD9XkcUThA7B8hQMKmDaiTLcC', 'WLHv2UAZm6z4KyaaELi5pjdbJh6RESMva1Rnn8pJVVh', '39azUYFWPz3VHgKCf3VChUwbpURdCHRxjWVowf5jUJjg']);
async function programs(l: Holder[], markets: string[]) {
  try {
    const at = await sol().getMultipleAccountsInfo(l.map((h) => new PublicKey(h.address)));
    l.forEach((h, i) => { if (h.kind === 'wallet' && (VAULTS.has(h.address) || markets.includes(h.address) || (at[i] && !at[i]!.owner.equals(SystemProgram.programId)))) h.kind = 'contract'; });
    return true;
  } catch {
    return false;
  }
}

export async function tokenFacts(address: string, only?: PlaceId): Promise<Facts | undefined> {
  const p = await pools(address, only);
  if (!p) return;
  const at = p.at, here = place(at), list = [...p.list].sort((a, b) => n(b.liquidity?.usd) - n(a.liquidity?.usd)), top = [...list].sort((a, b) => real([b]) - real([a]))[0];
  const symbol = word(top.baseToken.symbol);
  const [g, same, launch] = await Promise.all([secure(at, address), named(String(top.baseToken.symbol ?? '')).catch(() => []), at === 'robinhood' ? ponsOf(address, list.map((x) => String(x.pairAddress))).catch(() => undefined) : undefined]);
  const all = (f: (x: any) => unknown) => list.reduce((s, x) => s + n(f(x)), 0);
  const rows: any[] = g?.holders ?? [], own = (h: any) => String(h.address ?? h.account), born = Math.min(...list.map((x) => x.pairCreatedAt).filter(Boolean));
  const base = rows.slice(0, 10).map((h): Holder => ({ address: own(h), ...(h.token_account && { account: String(h.token_account) }), share: n(h.percent), kind: DEAD.test(own(h)) ? 'burned' : yes(h.is_contract) || h.tag ? 'contract' : 'wallet', ...(h.tag && { tag: word(h.tag) }), ...(yes(h.is_locked) && { locked: true }) }));
  // Solana's source does not say which holders are programs, but the network does.
  const told = at !== 'solana' || !base.length || (await programs(base, list.map((x) => String(x.pairAddress))));
  const maker = g?.creator_address ?? g?.creators?.[0]?.address;
  return {
    at, net: here.name, address, name: word(top.baseToken.name), symbol, read: new Date().toISOString(),
    price: n(top.priceUsd), value: [top, ...list].map((x) => n(x.marketCap ?? x.fdv)).find((v) => v > 0) ?? 0, pool: all((x) => x.liquidity?.usd), volume: all((x) => x.volume?.h24), worth: real(list), day: top.priceChange?.h24 ?? null,
    pools: list.length, buys: all((x) => x.txns?.h24?.buys), sells: all((x) => x.txns?.h24?.sells), born: Number.isFinite(born) ? born : null,
    checked: !!g, risks: g ? flags(g) : [], owner: g?.owner_address === undefined ? null : !g.owner_address || DEAD.test(g.owner_address) ? '' : String(g.owner_address),
    maker: maker ? { address: String(maker), share: n(g.creator_percent ?? 0) } : null,
    count: n(g?.holder_count), blind: !told,
    holders: base,
    safe: positions(g, all((x) => x.liquidity?.usd)).safe,
    ...(launch && { launch }),
    twins: same.filter((x) => x.p.baseToken.address.toLowerCase() !== address.toLowerCase() && String(x.p.baseToken.symbol).toLowerCase() === String(top.baseToken.symbol).toLowerCase() && x.liq > 1000).slice(0, 6).map((x) => ({ address: x.p.baseToken.address, at: x.at, symbol: word(x.p.baseToken.symbol), pool: x.liq, worth: x.worth })),
    links: [...(top.info?.websites ?? []), ...(top.info?.socials ?? [])].map((x: any) => String(x?.url ?? '').slice(0, 160)).filter((u) => /^https?:\/\/[^\s<>"']+$/i.test(u)).slice(0, 4), market: String(top.url ?? ''), scan: `${here.scan}/token/${address}`,
  };
}

const room = async (who: string) => {
  await limit(`check:${who}`, 25, 600);
  await limit('check', 40, 60).catch(() => { throw new Say('Many people are checking tokens right now. Try again in a minute.', 429); });
};
const keep = (key: string, data: unknown) => q('insert into looks (address, data) values ($1, $2::jsonb) on conflict (address) do update set data = excluded.data, at = now()', [key, JSON.stringify(data)]);
/** Tokens that go by a name, for people who have no address yet. */
export interface Named { address: string; at: PlaceId; name: string; symbol: string; pool: number; trades: number }
export async function findTokens(text: string, who: string): Promise<Named[]> {
  const name = word(text.replace(/^\s*\$/, '')).toLowerCase(), key = 'name:' + name;
  const [had] = await q(`select data from looks where address = $1 and at > now() - interval '4 minutes'`, [key]);
  if (had) return had.data as Named[];
  await room(who);
  const l = (await named(name)).slice(0, 8).map((x): Named => ({ address: x.p.baseToken.address, at: x.at, name: word(x.p.baseToken.name), symbol: word(x.p.baseToken.symbol), pool: x.liq, trades: x.trades }));
  await keep(key, l);
  return l;
}

/** One answer serves everybody for a few minutes. Nobody pays for it, so one person cannot ask without end, and all together stay within what the sources allow. */
export async function checkToken(address: string, who: string): Promise<Facts> {
  const [had] = await q(`select data from looks where address = $1 and at > now() - interval '4 minutes'`, [address]);
  if (had) return had.data as Facts;
  await room(who);
  const f = await tokenFacts(address);
  if (!f) throw new Say(`No market was found for this address on Robinhood Chain, Base, Ethereum, Arbitrum, BNB Chain or Solana. It may be a wallet, or a token that nobody trades yet.`, 404, 'none');
  await keep(address, f);
  return f;
}
/** For the picture of a page that somebody just opened: an older answer will do, and it never asks the sources by itself. */
export const keptCheck = async (address: string) => (await q(`select data from looks where address = $1`, [address]))[0]?.data as Facts | undefined;

/** For a card on somebody else's site. Its visitors must not use up what people here may ask, so cards have a small allowance of their own, and an older reading is shown with its time until there is a new one.
 *  `later` runs work after the answer is sent. */
export async function cardCheck(address: string, later: (work: () => Promise<unknown>) => void): Promise<Facts | undefined> {
  const [had] = await q(`select data, extract(epoch from now() - at)::float as age from looks where address = $1`, [address]), old = had?.data as Facts | undefined;
  if (old && had.age < 1800) return old;
  const read = async () => {
    await limit('card', 10, 60);
    // One reading at a time for a token, however many people look at its card.
    await limit(`card:${address}`, 1, old ? 300 : 20);
    const f = await tokenFacts(address);
    if (f) await keep(address, f);
    return f;
  };
  if (old && had.age < 86_400) { later(() => read().catch(() => {})); return old; }
  return read().then((f) => f ?? old, () => old);
}
