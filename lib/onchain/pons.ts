import { parseAbi } from 'viem';
import { node } from './chains';

/**
 * Tokens from Pons, a launchpad on Robinhood Chain. Its maker can take a part of every trade. That part is taken in the pool and not
 * in the token, so a check of the token's contract calls it free of tax. Here it is read where it is written.
 */
export interface Launch { by: 'Pons'; /** Percent of every trade. */ tax: number; fee: number }
const HOOK = '0xb496109611aafb4f4b3792fff19f7bc80e5d65cc', FACTORY = '0x7ed598bcef8bd9edd8c97a195c6d13f40801ec7e';
const v3 = parseAbi(['function launches(bytes32) view returns (bool registered, bool first, address token, address quote, address creator, address vest, uint16 tax, uint16 share, uint16 buyback, uint16 fee, uint16 impact, bool on, uint64 secs)']);
const v2 = parseAbi(['struct L { address token; address curve; address deployer; address creator; address pair; uint256 goal; uint24 poolFee; int24 spacing; uint16 tax; bool buyback; uint8 phase; uint256 a; uint256 b; uint256 c; bool exists; }', 'function getLaunchedToken(address) view returns (L)']);

/** What Pons takes, or nothing when the token is not from there. `pools` are the ids that DEX Screener gives, which for these pools are the ids Pons uses. */
export async function ponsOf(token: string, pools: string[]): Promise<Launch | undefined> {
  const c = node('robinhood'), same = (a: string) => a.toLowerCase() === token.toLowerCase(), ids = pools.filter((x) => /^0x[0-9a-f]{64}$/i.test(x)).slice(0, 4);
  const [old, ...now] = await Promise.allSettled([
    c.readContract({ address: FACTORY, abi: v2, functionName: 'getLaunchedToken', args: [token.toLowerCase() as `0x${string}`] }),
    ...ids.map((id) => c.readContract({ address: HOOK, abi: v3, functionName: 'launches', args: [id as `0x${string}`] })),
  ]);
  for (const r of now) if (r.status === 'fulfilled') { const l = r.value as readonly unknown[]; if (l[0] && same(String(l[2]))) return { by: 'Pons', tax: Number(l[6]) / 100, fee: Number(l[9]) / 100 }; }
  if (old.status === 'fulfilled') { const l = old.value as { exists: boolean; token: string; tax: number }; if (l.exists && same(l.token)) return { by: 'Pons', tax: l.tax / 100, fee: 1 }; }
  return undefined;
}
/** The same in one line, for a report. */
export const ponsLine = (l: Launch) => (l.tax > 0 ? `Creator tax: ${l.tax}% of every buy and every sale goes to the maker, on top of the ${l.fee}% fee of ${l.by}. It is taken in the pool, so the contract check does not see it. It was fixed at launch and cannot be raised` : `Creator tax: none. A trade pays the ${l.fee}% fee of ${l.by}`);
