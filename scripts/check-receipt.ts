/** Checks one receipt against Robinhood Chain, without trusting the site: npm run receipt -- 3 */
import { createPublicClient, http, type Hex } from 'viem';
import { CHAINS } from '../lib/money/coins';
import { ABI, leafOf, rootFrom, type Slip } from '../lib/onchain/leaf';

type Answer = Slip & { page: number | null; sealed: boolean; proof?: Hex[] };
const BOOK = (process.env.BOOK ?? '0x9072a727d704e83ed53f455322dfdcac40801dd1') as Hex;
const site = process.env.SITE ?? 'https://worvane.xyz';
const no = Number(process.argv[2]);
const stop = (why: string): never => { console.error(why); process.exit(1); };
if (!Number.isInteger(no) || no < 1) stop('Say which receipt: npm run receipt -- 3');

// Until the site is open it wants the text from the private link.
const res = await fetch(`${site}/api/receipts/${no}`, { headers: process.env.DOOR ? { cookie: `door=${process.env.DOOR}` } : {}, redirect: 'manual' });
if (!res.headers.get('content-type')?.includes('json')) stop('The site is not open yet. Set DOOR to the text at the end of your private link.');
const r = (await res.json()) as Answer & { error?: string };
if (!res.ok) stop(r.error ?? `The site answered ${res.status}.`);
if (r.page === null || !r.sealed) stop(`Receipt ${no} is not on the network yet. New ones go there once an hour.`);

const net = createPublicClient({ transport: http(process.env.RPC ?? CHAINS.robinhood.rpc) });
const page = await net.readContract({ address: BOOK, abi: ABI, functionName: 'page', args: [BigInt(r.page!)] });
const leaf = leafOf(r), root = rootFrom(leaf, r.proof ?? []);
const day = (s: number | bigint) => new Date(Number(s) * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';

console.log(`Receipt ${r.no}, ${r.worker}, paid $${(r.paid / 1e6).toFixed(2)}, went back $${(r.back / 1e6).toFixed(2)}
Worked   ${day(r.from)} to ${day(r.to)}
Sealed   ${day(page.sealedAt)}, page ${r.page} with ${page.count} receipts
Contract ${BOOK}
Root on the network  ${page.root}
Root worked out here ${root}`);
if (root !== page.root) stop('They differ. This receipt is not the one that was sealed.');
console.log('They match. This receipt has not changed since it was sealed.');
