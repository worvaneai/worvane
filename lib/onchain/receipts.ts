import { randomBytes } from 'node:crypto';
import { encodeDeployData, getAddress, isAddress, type Hex } from 'viem';
import contract from '../../contracts/WorvaneReceipts.json';
import { alarm } from '../core/alarm';
import { evm, evmAccount, evmReady, evmWallet } from '../money/chain';
import { CHAINS } from '../money/coins';
import { q, type Row } from '../core/db';
import { alone } from '../money/flow';
import { Say } from '../core/http';
import { whole } from '../money/token';
import { ABI, leafOf, markOf, proofOf, rowsOf, type Slip } from './leaf';
import { WORKERS } from '../agents/workers';

/**
 * Every task leaves a receipt: worker, price, time and a fingerprint, without a name or a word of the work.
 * Once an hour the new ones become one page of the contract on Robinhood Chain, which nobody can change afterwards.
 */
export const SCAN = 'https://robinhoodchain.blockscout.com';
const HOUR = 3_600_000;
interface Book { address: Hex; tx: string; since: string; source?: boolean }
export async function book(): Promise<Book | undefined> {
  const [r] = await q(`select value from settings where key = 'receipts'`);
  return r ? JSON.parse(r.value) : undefined;
}
const keep = (b: Book) => q(`insert into settings (key, value) values ('receipts', $1) on conflict (key) do update set value = excluded.value`, [JSON.stringify(b)]);
const ownerOf = () => (process.env.OWNER ?? '').split(/[\s,]+/).find((x) => isAddress(x)) as Hex | undefined;
const chain = () => evm('robinhood');

/** What it takes to publish the contract, for the owner's page. */
export async function bookState() {
  const b = await book();
  if (b) return { address: b.address, tx: b.tx, pages: Number((await q(`select count(*)::int as n from seals where status = 'done'`))[0].n), open: (await q('select count(*)::int as n from receipts where seal is null'))[0].n as number };
  if (!evmReady() || !ownerOf()) return { missing: 'Set PAY_KEY_EVM, TREASURY_EVM and your wallet address in OWNER first.' };
  const has = await chain().getBalance({ address: evmAccount().address }).catch(() => null);
  return { fuel: evmAccount().address, ready: has !== null && has > 50_000_000_000_000n };
}
/** Puts the contract on Robinhood Chain from the server's wallet. The owner's own wallet becomes its owner. */
export async function publish() {
  const owner = ownerOf();
  if (!evmReady() || !owner) throw new Say('Set PAY_KEY_EVM, TREASURY_EVM and your wallet address in OWNER first.');
  const done = await alone(async () => {
    if (await book()) throw new Say('It is already published.');
    const me = evmAccount().address, data = encodeDeployData({ abi: ABI, bytecode: contract.code as Hex, args: [owner, me] });
    if ((await chain().getBalance({ address: me })) < 50_000_000_000_000n) throw new Say(`The server wallet needs a little ETH on Robinhood Chain first, about $1. Send it to ${me}.`);
    const [old] = await q(`select value from settings where key = 'receipts:tx'`);
    // A press that broke off is picked up again instead of publishing a second one.
    const tx = (old?.value as Hex) ?? (await evmWallet('robinhood').sendTransaction({ data } as any));
    await q(`insert into settings (key, value) values ('receipts:tx', $1) on conflict (key) do update set value = excluded.value`, [tx]);
    const r = await chain().waitForTransactionReceipt({ hash: tx, timeout: 45_000 }).catch(async () => {
      if (!(await chain().getTransaction({ hash: tx }).catch(() => null))) await q(`delete from settings where key = 'receipts:tx'`);
      throw new Say('The network has not confirmed it yet. Press again in a minute.', 504);
    });
    if (r.status !== 'success' || !r.contractAddress) { await q(`delete from settings where key = 'receipts:tx'`); throw new Say('The network refused it. Try again.'); }
    const address = r.contractAddress, [code, o, s] = await Promise.all([chain().getCode({ address }), chain().readContract({ address, abi: ABI, functionName: 'owner' }), chain().readContract({ address, abi: ABI, functionName: 'sealer' })]);
    if (code !== contract.runs || getAddress(o) !== getAddress(owner) || getAddress(s) !== me) throw new Error(`The contract at ${address} is not the one we sent.`);
    await keep({ address, tx, since: new Date().toISOString() });
    return address;
  });
  if (!done) throw new Say('The server wallet is busy. Try again in a minute.', 409);
  await showSource().catch((e) => console.error('SOURCE', String(e).slice(0, 200)));
  return done;
}
/** Anyone should be able to read the source next to the contract. Sourcify checks that the two match. */
async function showSource() {
  const b = await book();
  if (!b || b.source) return;
  const at = `https://sourcify.dev/server/v2/contract/4663/${b.address}`;
  const found = await fetch(at, { signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? (r.json() as any) : null));
  if (found?.match) return keep({ ...b, source: true });
  await fetch(`https://sourcify.dev/server/v2/verify/4663/${b.address}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ stdJsonInput: contract.input, compilerVersion: contract.compiler, contractIdentifier: 'WorvaneReceipts.sol:WorvaneReceipts', creationTransactionHash: b.tx }), signal: AbortSignal.timeout(15_000) });
}

const nameOf = (id: string) => (id === 'team' ? 'The team' : (WORKERS[id as keyof typeof WORKERS]?.name ?? 'Own worker'));
/** Work as it is on a receipt. Files by their fingerprint only. */
export async function workOf(runId: string) {
  const [[r], files] = await Promise.all([q('select ask, answer, error from runs where id = $1', [runId]), q(`select encode(sha256(data), 'hex') as h from files where run_id = $1 and made`, [runId])]);
  return r && { ask: r.ask as string, answer: (r.answer || r.error || '') as string, files: files.map((f) => f.h as string) };
}
/** Receipts for all work that ended since the contract is there. */
async function write(since: string) {
  const runs = await q(
    `select r.id, r.price::float8 as paid, floor(extract(epoch from r.created_at))::int as a, floor(extract(epoch from r.done_at))::int as b, t.worker, coalesce((select sum(micros) from ledger where ref = 'back:' || r.id), 0)::float8 as back
     from runs r join tasks t on t.id = r.task_id where r.done_at >= $1 and r.status in ('done', 'failed') and r.price > 0 and not exists (select 1 from receipts x where x.run_id = r.id) and not exists (select 1 from hires h where h.run_id = r.id and h.status <> 'paid') order by r.done_at limit 500`,
    [since],
  );
  for (const r of runs) {
    const w = await workOf(r.id);
    if (!w) continue;
    const salt = ('0x' + randomBytes(32).toString('hex')) as Hex;
    await q(`with n as (insert into receipts (run_id, worker, paid, back, a, b, mark) values ($1, $2, $3, $4, $5, $6, $7) on conflict (run_id) do nothing returning run_id) insert into salts (run_id, salt) select run_id, $8 from n`, [r.id, nameOf(r.worker), r.paid, Math.min(r.paid, r.back), r.a, r.b, markOf(salt, w), salt]).catch((e) => console.error('RECEIPT', String(e).slice(0, 200)));
  }
  // The number stays when the task is deleted, so the receipt can still say what was burned.
  await q('update token_runs x set receipt = r.no from receipts r where r.run_id = x.run_id and x.receipt is null');
}
/** For work that was just paid for, so that its receipt can go out with the answer. */
export const writeNow = async () => { const b = await book(); if (b) await write(b.since); };
const slip = (r: Row): Slip => ({ no: Number(r.no), worker: r.worker, paid: Number(r.paid), back: Number(r.back), from: Number(r.a), to: Number(r.b), mark: r.mark });
const onPage = (id: number) => q('select * from receipts where seal = $1 order by no', [id]);

/** Every minute: write the new receipts, and once an hour put them on the network. */
export async function tendReceipts() {
  const b = await book();
  if (!b) return;
  await write(b.since);
  if (!b.source && new Date().getMinutes() % 10 === 0) await showSource().catch(() => {});
  const [open] = await q(`select id, root, n, a, b, tx, at < now() - interval '10 minutes' as old from seals where status = 'sent' order by id limit 1`);
  const [due] = await q(`select min(b)::int as first, (select max(at) from seals) as last from receipts where seal is null`);
  const time = Date.now(), ripe = !open && due.first && time - due.first * 1000 >= HOUR && (!due.last || time - +new Date(due.last) >= HOUR);
  if (!open && !ripe) return;
  await alone(async () => {
    const total = Number(await chain().readContract({ address: b.address, abi: ABI, functionName: 'total' }));
    if (open && open.id < total) {
      const p = await chain().readContract({ address: b.address, abi: ABI, functionName: 'page', args: [BigInt(open.id)] });
      if (p.root !== open.root) throw new Error(`Page ${open.id} on the network is not ours.`);
      return q(`update seals set status = 'done' where id = $1`, [open.id]);
    }
    if (open) return open.old ? send(b, open) : undefined;
    const list = await q('select * from receipts where seal is null order by no limit 5000');
    const root = rowsOf(list.map((r) => leafOf(slip(r)))).at(-1)![0], a = Math.min(...list.map((r) => Number(r.a))), z = Math.max(...list.map((r) => Number(r.b)));
    // Written down first. If this server stops here, the same page is sent later, and the contract takes it only once.
    await q(`with s as (insert into seals (id, root, n, a, b) values ($1, $2, $3, $4, $5) returning id) update receipts set seal = s.id from s where no = any($6::bigint[])`, [total, root, list.length, a, z, list.map((r) => r.no)]);
    return send(b, { id: total, root, n: list.length, a, b: z });
  });
}
async function send(b: Book, s: Row) {
  try {
    const tx = await evmWallet('robinhood').writeContract({ address: b.address, abi: ABI, functionName: 'seal', args: [BigInt(s.id), s.root, s.n, BigInt(s.a), BigInt(s.b)] } as any);
    await q('update seals set tx = $2, at = now() where id = $1', [s.id, tx]);
  } catch (e) {
    await q('update seals set at = now() where id = $1', [s.id]);
    throw String(e).includes('insufficient funds') ? new Error(`The server wallet has no ETH on ${CHAINS.robinhood.name}, so receipts wait. Send about $1 to ${evmAccount().address}.`) : e;
  }
}

const view = (r: Row) => ({ ...slip(r), page: r.seal === null ? null : Number(r.seal), sealed: r.status === 'done', tx: (r.tx ?? null) as string | null });
/** For the public page. */
export async function ledgerOfWork(before = 0) {
  const b = await book();
  const [[n], list, pages] = await Promise.all([
    q(`select count(*)::int as tasks, coalesce(sum(paid - back), 0)::float8 as paid, count(*) filter (where back > 0)::int as returned, coalesce(avg(b - a) filter (where back = 0), 0)::float8 as took from receipts`),
    q(`select r.*, s.status, s.tx from receipts r left join seals s on s.id = r.seal where ($1 = 0 or r.no < $1) order by r.no desc limit 40`, [before]),
    q(`select id, root, n, a, b, tx from seals where status = 'done' order by id desc limit 24`),
  ]);
  return { book: b ? { address: b.address, tx: b.tx, since: b.since, source: !!b.source } : null, sum: n as { tasks: number; paid: number; returned: number; took: number }, list: list.map(view), pages: pages.map((p) => ({ id: Number(p.id), root: p.root as string, n: Number(p.n), from: Number(p.a), to: Number(p.b), tx: p.tx as string })) };
}
/** All sealed receipts and pages. A page only comes with all of its receipts, or its root could not be worked out. */
export async function sealed(after = 0, most = 1000) {
  const [list, pages] = await Promise.all([
    q(`select r.*, s.status, s.tx from receipts r join seals s on s.id = r.seal where s.status = 'done' and r.no > $1 order by r.no limit $2`, [after, most]),
    q(`select id, root, n, a, b, tx, at from seals where status = 'done' order by id`),
  ]);
  return { contract: (await book())?.address ?? null, chainId: CHAINS.robinhood.id, receipts: list.map((r) => ({ ...slip(r), page: Number(r.seal) })), next: list.length === most ? Number(list.at(-1)!.no) : null, pages: pages.map((p) => ({ id: Number(p.id), root: p.root as Hex, count: Number(p.n), from: Number(p.a), to: Number(p.b), sealedAt: new Date(p.at).toISOString(), tx: p.tx as string })) };
}
/** One receipt with everything that is needed to check it. The work itself is added only for its owner, or when it is on a shared page. */
export async function receipt(no: number, userId?: string) {
  if (!Number.isSafeInteger(no) || no < 1) return;
  const [r] = await q(`select r.*, s.status, s.tx, s.root, s.at from receipts r left join seals s on s.id = r.seal where r.no = $1`, [no]);
  if (!r) return;
  const b = await book(), all = r.seal === null ? [] : await onPage(r.seal);
  const [c] = await q(`select x.units::text as units, x.back::text as back, x.burn::text as burn, o.tx, o.status = 'done' as burned from token_runs x left join token_outs o on o.id = x.burn_out where x.receipt = $1`, [no]);
  const [open] = r.run_id ? await q(`select t.id as task, s.salt, t.user_id = $2 as mine, h.slug from runs x join tasks t on t.id = x.task_id join salts s on s.run_id = x.id left join shares h on h.task_id = t.id and h.blocked is null and x.created_at <= h.upto and x.status = 'done' where x.id = $1 and (t.user_id = $2 or h.slug is not null)`, [r.run_id, userId ?? '']) : [];
  return {
    ...view(r), root: (r.root ?? null) as Hex | null, sealedAt: r.status === 'done' ? new Date(r.at).toISOString() : null, contract: b?.address ?? null, chainId: CHAINS.robinhood.id,
    proof: r.seal === null ? null : proofOf(rowsOf(all.map((x) => leafOf(slip(x)))), all.findIndex((x) => Number(x.no) === no)),
    /** Paid with $WORVANE: how many, and what was burned of them. */
    token: c ? { paid: whole(BigInt(c.units) - BigInt(c.back)), back: whole(c.back), burn: whole(c.burn), tx: c.burned ? (c.tx as string) : null } : null,
    work: open ? { salt: open.salt as Hex, ...(await workOf(r.run_id))!, task: open.mine ? (open.task as string) : null, slug: (open.slug ?? null) as string | null } : null,
  };
}
/** The receipts of a task, by its runs. */
export const receiptsOf = async (runs: string[]) => Object.fromEntries((await q('select run_id, no from receipts where run_id = any($1::text[])', [runs])).map((r) => [r.run_id, Number(r.no)])) as Record<string, number>;
export const tend = () => tendReceipts().catch((e) => alarm('RECEIPTS', String(e instanceof Error ? e.message : e).slice(0, 300)));
