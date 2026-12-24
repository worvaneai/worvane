import { randomBytes } from 'node:crypto';
import { getAddress, isAddress, parseAbi, parseSignature, recoverTypedDataAddress, type Hex } from 'viem';
import { alarm } from '../core/alarm';
import { walletUser } from '../accounts/auth';
import { erc20, evm, evmAccount, evmReady, evmWallet } from './chain';
import { CHAINS, COINS } from './coins';
import { q, tx } from '../core/db';
import { alone } from './flow';
import { Say } from '../core/http';
import { addMoney } from './money';
import { writeNow } from '../onchain/receipts';
import { startTask } from '../agents/tasks';
import { WORKERS, readShot, type WorkerId } from '../agents/workers';

/**
 * Programs hire a worker without an account: they sign a payment in USDG on Robinhood Chain and get the answer back (x402, version 2).
 * The signature is checked first, then the work is done, and only finished work is collected. Work that fails is never charged.
 */
export const HIRED = ['researcher', 'chain', 'writer', 'studio'] as const satisfies readonly WorkerId[];
export type Hired = (typeof HIRED)[number];
export const isHired = (s: string): s is Hired => (HIRED as readonly string[]).includes(s);
const NET = `eip155:${CHAINS.robinhood.id}`, USDG = COINS.USDG.at.robinhood as Hex, DOMAIN = { name: 'Global Dollar', version: '1' };
/** The signature has to hold until the work is done. */
const HOLD = 900, LEAST = 420;
const abi = [...erc20, ...parseAbi(['function transferWithAuthorization(address from, address to, uint256 value, uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32 r, bytes32 s)', 'function authorizationState(address, bytes32) view returns (bool)'])] as const;
const TYPES = { TransferWithAuthorization: [{ name: 'from', type: 'address' }, { name: 'to', type: 'address' }, { name: 'value', type: 'uint256' }, { name: 'validAfter', type: 'uint256' }, { name: 'validBefore', type: 'uint256' }, { name: 'nonce', type: 'bytes32' }] } as const;

export const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64');
export const hireReady = () => evmReady();
/** What the answer 402 says: how much, in what, to whom. */
export function terms(worker: Hired, url: string, error = 'PAYMENT-SIGNATURE header is required') {
  const w = WORKERS[worker];
  return {
    x402Version: 2, error,
    resource: { url, description: `${w.name}: ${w.does}. Send {"task": "..."} as JSON.`, mimeType: 'application/json', serviceName: 'Worvane', tags: ['ai', 'agent', worker] },
    accepts: [{ scheme: 'exact', network: NET, amount: String(w.micros), asset: USDG, payTo: evmAccount().address, maxTimeoutSeconds: HOLD, extra: { ...DOMAIN, assetTransferMethod: 'eip3009' } }],
  };
}
/** A payment that is not good enough. The answer is 402 again, with the reason. */
export class Unpaid extends Error {
  constructor(message: string, readonly reason: string, readonly payer?: string, readonly transaction = '') { super(message); }
}
interface Auth { from: Hex; to: Hex; value: bigint; validAfter: bigint; validBefore: bigint; nonce: Hex; signature: Hex }

function read(header: string): { accepted: any; a: Auth } {
  try {
    if (header.length > 8000) throw 0;
    const p = JSON.parse(Buffer.from(header, 'base64').toString('utf8')), x = p.payload.authorization, signature = p.payload.signature;
    if (p.x402Version !== 2 || !isAddress(x.from) || !isAddress(x.to) || !/^0x[0-9a-fA-F]{64}$/.test(x.nonce) || !/^0x[0-9a-fA-F]{130}$/.test(signature)) throw 0;
    return { accepted: p.accepted ?? {}, a: { from: getAddress(x.from), to: getAddress(x.to), value: BigInt(x.value), validAfter: BigInt(x.validAfter), validBefore: BigInt(x.validBefore), nonce: x.nonce.toLowerCase(), signature } };
  } catch {
    throw new Say('The PAYMENT-SIGNATURE header could not be read. It holds the x402 version 2 payment as base64 JSON, signed by an ordinary wallet.', 400);
  }
}
const args = (a: Auth) => { const s = parseSignature(a.signature); return [a.from, a.to, a.value, a.validAfter, a.validBefore, a.nonce, Number(s.v ?? BigInt(27 + s.yParity)), s.r, s.s] as const; };

async function check(worker: Hired, header: string): Promise<Auth> {
  const { accepted, a } = read(header), bad = (m: string, reason: string) => new Unpaid(m, reason, a.from), now = Math.floor(Date.now() / 1000), price = BigInt(WORKERS[worker].micros), me = evmAccount().address;
  if (accepted.scheme !== 'exact') throw bad('Only the scheme "exact" is taken.', 'unsupported_scheme');
  if (accepted.network !== NET || String(accepted.asset).toLowerCase() !== USDG.toLowerCase()) throw bad('Pay in USDG on Robinhood Chain.', 'invalid_network');
  if (a.to !== me) throw bad('The payment goes to another address.', 'invalid_exact_evm_payload_recipient_mismatch');
  if (a.value !== price) throw bad(`The price is ${price} units, which is $${(Number(price) / 1e6).toFixed(2)}.`, 'invalid_exact_evm_payload_authorization_value_mismatch');
  if (Number(a.validAfter) > now) throw bad('The signature is not valid yet.', 'invalid_exact_evm_payload_authorization_valid_after');
  if (Number(a.validBefore) < now + LEAST) throw bad(`The signature has to stay valid for at least ${LEAST} seconds, because you pay only when the work is done.`, 'invalid_exact_evm_payload_authorization_valid_before');
  const by = await recoverTypedDataAddress({ domain: { ...DOMAIN, chainId: CHAINS.robinhood.id, verifyingContract: USDG }, types: TYPES, primaryType: 'TransferWithAuthorization', message: a, signature: a.signature }).catch(() => '');
  if (by !== a.from) throw bad('The signature does not belong to the wallet that pays.', 'invalid_exact_evm_payload_signature');
  return a;
}
/** Asks the network whether the payment would go through right now. */
async function dryRun(a: Auth) {
  const c = evm('robinhood'), [has, used] = await Promise.all([c.readContract({ address: USDG, abi, functionName: 'balanceOf', args: [a.from] }), c.readContract({ address: USDG, abi, functionName: 'authorizationState', args: [a.from, a.nonce] })]);
  if (used) throw new Unpaid('This signature was already used.', 'invalid_transaction_state', a.from);
  if (has < a.value) throw new Unpaid('There is not enough USDG in the wallet.', 'insufficient_funds', a.from);
  await c.simulateContract({ address: USDG, abi, functionName: 'transferWithAuthorization', args: args(a), account: evmAccount().address }).catch(() => { throw new Unpaid('The network would refuse this payment.', 'invalid_transaction_state', a.from); });
}

/** Takes the money for finished work. True once it is there. Sent from the server's wallet, one at a time. */
async function collect(id: string): Promise<{ ok: boolean; tx: string; reason?: string }> {
  for (let i = 0; i < 60; i++) {
    const r = await alone(async () => {
      const [h] = await q('select * from hires where id = $1', [id]);
      if (h.status === 'paid') return { ok: true, tx: h.tx as string };
      if (h.status !== 'done') return { ok: false, tx: (h.tx ?? '') as string, reason: 'unexpected_settle_error' };
      const a: Auth = { from: h.payer, to: evmAccount().address, value: BigInt(h.units), validAfter: BigInt(h.after), validBefore: BigInt(h.before), nonce: h.nonce, signature: h.signature };
      let hash = h.tx as Hex | null;
      if (!hash) {
        try {
          await dryRun(a);
          hash = await evmWallet('robinhood').writeContract({ address: USDG, abi, functionName: 'transferWithAuthorization', args: args(a) } as any);
        } catch (e) {
          if (!(e instanceof Unpaid)) { alarm('HIRE', `Finished work could not be collected: ${String(e).slice(0, 200)}`); return { ok: false, tx: '', reason: 'unexpected_settle_error' }; }
          await drop(id, 'unpaid');
          return { ok: false, tx: '', reason: e.reason };
        }
        await q('update hires set tx = $2 where id = $1', [id, hash]);
      }
      const got = await evm('robinhood').waitForTransactionReceipt({ hash: hash!, timeout: 40_000 }).catch(() => null);
      if (!got) {
        // Forgotten by the network: the next try sends it again, or finds that the signature has run out.
        if (Date.now() - +new Date(h.at) > 1_800_000 && !(await evm('robinhood').getTransaction({ hash: hash! }).catch(() => null))) await q('update hires set tx = null where id = $1', [id]);
        return { ok: false, tx: hash!, reason: 'settlement_pending' };
      }
      if (got.status !== 'success') { await drop(id, 'unpaid'); return { ok: false, tx: hash!, reason: 'invalid_transaction_state' }; }
      await q(`update hires set status = 'paid', signature = '' where id = $1`, [id]);
      return { ok: true, tx: hash! };
    });
    if (r) return r;
    await new Promise((f) => setTimeout(f, 1500));
  }
  return { ok: false, tx: '', reason: 'unexpected_settle_error' };
}
/** The work failed, or the wallet was emptied meanwhile. Nothing was paid, so nothing stays: no balance, and no answer. */
async function drop(id: string, status: 'failed' | 'unpaid') {
  await tx(async (t) => {
    const [h] = await t(`update hires set status = $2, signature = '' where id = $1 and status in ('working', 'done') returning user_id, task_id, run_id, units`, [id, status]);
    if (!h) return;
    // What it cost us still counts for the daily limit.
    if (h.run_id) await t('update hires set cost = (select cost_usd from runs where id = $2) where id = $1', [id, h.run_id]);
    // The entry that paid for the task leaves with it, and so does what came back when the task failed.
    await t(`delete from ledger where ref in ('x402:' || $1::text, $2::text, 'back:' || $2::text)`, [id, h.run_id ?? '']);
    if (h.task_id) await t('delete from tasks where id = $1', [h.task_id]);
  });
}

export interface Job { id: string; worker: string; status: 'working' | 'done' | 'failed' | 'unpaid'; answer?: string; files?: { name: string; url: string }[]; receipt?: string; transaction?: string; error?: string }
/** What a program sees of its job. The number of the job is the key to it, so nobody else can guess it. */
export async function job(id: string, origin: string): Promise<Job | undefined> {
  const [h] = await q('select h.*, r.answer, x.no from hires h left join runs r on r.id = h.run_id left join receipts x on x.run_id = h.run_id where h.id = $1', [id]);
  if (!h) return;
  const base = { id, worker: WORKERS[h.worker as Hired].name };
  if (h.status === 'failed') return { ...base, status: 'failed', error: 'The worker could not finish. You were not charged.' };
  if (h.status === 'unpaid') return { ...base, status: 'unpaid', error: 'The payment did not go through, so the work was deleted.' };
  if (h.status !== 'paid') return { ...base, status: 'working' };
  if (h.answer === null) return { ...base, status: 'failed', error: 'This job was deleted.' };
  const files = await q('select id, name from files where run_id = $1 and made order by at', [h.run_id]);
  return { ...base, status: 'done', answer: h.answer, files: files.map((f) => ({ name: f.name, url: `${origin}/api/hire/jobs/${id}/${f.id}` })), ...(h.no && { receipt: `${origin}/receipts/${h.no}` }), transaction: h.tx };
}
export const jobFile = async (id: string, file: string) => (await q(`select f.id, f.name, f.size from hires h join files f on f.run_id = h.run_id where h.id = $1 and f.id = $2 and f.made and h.status = 'paid'`, [id, file]))[0] as { id: string; name: string; size: number } | undefined;

/** Checks the payment, does the work, takes the money. */
export async function hire(worker: Hired, task: string, shape: unknown, header: string): Promise<{ id: string; paid: { ok: boolean; tx: string; reason?: string; payer: string } }> {
  const a = await check(worker, header);
  // The same signature again means that the caller lost the line. The work is not done twice.
  const [had] = await q('select id, status, tx, worker from hires where nonce = $1 and payer = $2', [a.nonce, a.from]);
  if (had?.status === 'paid') return { id: had.id, paid: { ok: true, tx: had.tx, payer: a.from } };
  if (had) throw had.status === 'working' || had.status === 'done' ? new Say(`This job is still running. Look at /api/hire/jobs/${had.id}`, 409, had.id) : new Unpaid('This signature was used for a job that did not finish. Sign a new one.', 'invalid_transaction_state', a.from);
  const [bad] = await q(`select count(*)::int as n from hires where payer = $1 and status = 'unpaid' and at > now() - interval '1 day'`, [a.from]);
  if (bad.n >= 2) throw new Say('Two payments from this wallet did not go through today. Try again tomorrow.', 403);
  // Someone could do this with many wallets. Then it closes for everyone until tomorrow.
  const [all] = await q(`select count(*)::int as n from hires where status = 'unpaid' and at > now() - interval '1 day'`);
  if (all.n >= 25) { alarm('HIRE', 'Too many jobs were not paid for today, so hiring by signature is closed until tomorrow.'); throw new Say('Hiring by signature is closed until tomorrow.', 503); }
  await dryRun(a);
  const id = randomBytes(24).toString('base64url'), user = await walletUser(a.from), units = Number(a.value);
  const [mine] = await q(`insert into hires (id, user_id, worker, payer, units, "after", "before", nonce, signature) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) on conflict (payer, nonce) do nothing returning id`, [id, user, worker, a.from, units, Number(a.validAfter), Math.min(Number(a.validBefore), 4e9), a.nonce, a.signature]);
  if (!mine) throw new Say('This job is already running.', 409);
  let work: () => Promise<void>;
  try {
    await addMoney(q, user, units, 'Paid by signature', 'x402:' + id);
    const s = await startTask(user, worker, task, { via: 'agent', shot: worker === 'studio' ? readShot({ kind: 'picture', shape }) : undefined });
    await q('update hires set task_id = $2, run_id = (select id from runs where task_id = $2 limit 1) where id = $1', [id, s.id]);
    work = s.work;
  } catch (e) {
    await drop(id, 'failed');
    throw e;
  }
  await work();
  const paid = await close(id);
  if (paid.ok) await writeNow().catch((e) => alarm('RECEIPTS', e));
  return { id, paid: { ...paid, payer: a.from } };
}
async function close(id: string) {
  const [r] = await q(`update hires h set status = 'done' from runs r where h.id = $1 and h.status = 'working' and r.id = h.run_id and r.status = 'done' returning h.id`, [id]);
  if (r) return collect(id);
  const [h] = await q('select h.status, r.status as run from hires h left join runs r on r.id = h.run_id where h.id = $1', [id]);
  if (h.status === 'done') return collect(id);
  if (h.status === 'working' && h.run !== 'working') await drop(id, 'failed');
  return { ok: false, tx: '', reason: 'work_failed' };
}
/** What a server left behind when it stopped halfway. */
export async function tendHires() {
  if (!evmReady()) return;
  const open = await q(`select h.id from hires h left join runs r on r.id = h.run_id where (h.status = 'done' and h.at < now() - interval '3 minutes') or (h.status = 'working' and h.at < now() - interval '3 minutes' and (r.status is null or r.status <> 'working')) order by h.at limit 5`);
  for (const h of open) await close(h.id).catch((e) => alarm('HIRE', h.id, e));
}
