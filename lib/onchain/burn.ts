import { getAddress, isAddress, parseAbiItem, parseUnits, type Hex } from 'viem';
import { evm } from '../money/chain';
import { q } from '../core/db';

/**
 * Burning $WORVANE. The user burns from a wallet of their own, and we only look at the chain to see that it happened.
 * Nothing goes through a wallet of ours, and what is burned is gone: the token's own burn function makes the supply smaller.
 */
export const token = () => { const a = (process.env.WORVANE_TOKEN ?? '').trim(); return isAddress(a) ? getAddress(a) : undefined; };
export const CHAIN = 4663;
/** Whole tokens that putting a worker up costs. The owner can change it, because the price of a token moves. */
export const DEFAULT = 100_000;
export const price = async () => Number((await q(`select value from settings where key = 'burn'`))[0]?.value ?? DEFAULT);
export const units = (whole: number) => parseUnits(String(whole), 18);

const EVENT = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)'), ZERO = '0x0000000000000000000000000000000000000000';
export interface Burn { tx: Hex; wallet: string; units: bigint }
const ways = async (userId: string) => (await q(`select value from identities where user_id = $1 and kind = 'eth'`, [userId])).map((r) => r.value as string).filter((a) => isAddress(a, { strict: false }));
/** The wallets that may burn for this account. Anybody can see a burn on the chain, so one from another wallet proves nothing. */
export const walletsOf = ways;

/** One transaction, if it is a burn of enough tokens by one of these wallets. `wait` means that the network does not know it yet. */
export async function burnIn(tx: Hex, wallets: string[], least: bigint): Promise<Burn | 'wait' | undefined> {
  const at = token(), mine = new Set(wallets.map((w) => w.toLowerCase()));
  if (!at) return;
  const r = await evm('robinhood').getTransactionReceipt({ hash: tx }).catch((e) => { if (/not be found|not found/i.test(String(e?.message))) return null; throw e; });
  if (!r) return 'wait';
  if (r.status !== 'success') return;
  for (const l of r.logs) {
    if (l.address.toLowerCase() !== at.toLowerCase() || l.topics.length !== 3 || l.topics[0] !== '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef') continue;
    const from = '0x' + l.topics[1]!.slice(26), to = l.topics[2]!.slice(26);
    if (/^0+$/.test(to) && mine.has(from.toLowerCase()) && BigInt(l.data) >= least) return { tx, wallet: getAddress(from), units: BigInt(l.data) };
  }
  return undefined;
}
/** Looks for the burn itself. A wallet on a phone often sends it and never tells the page. */
export async function findBurn(wallets: string[], least: bigint, since: number, used: Set<string>): Promise<Burn | undefined> {
  const at = token();
  if (!at || !wallets.length) return;
  const c = evm('robinhood'), top = await c.getBlock(), back = top.number > 20_000n ? await c.getBlock({ blockNumber: top.number - 20_000n }) : top;
  const pace = Math.max(0.05, Number(top.timestamp - back.timestamp) / 20_000), far = BigInt(Math.min(90_000, Math.ceil((Number(top.timestamp) - since / 1000 + 60) / pace)));
  for (let to = top.number; to > top.number - far && to > 0n; to -= 9000n) {
    const from = to > 8999n ? to - 8999n : 0n;
    const logs = await c.getLogs({ address: at, event: EVENT, args: { from: wallets as Hex[], to: ZERO }, fromBlock: from, toBlock: to });
    const hit = logs.reverse().find((l) => (l.args.value ?? 0n) >= least && !used.has(l.transactionHash.toLowerCase()));
    if (hit) return { tx: hit.transactionHash, wallet: hit.args.from!, units: hit.args.value! };
  }
  return undefined;
}
