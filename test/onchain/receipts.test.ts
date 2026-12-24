import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import '../support/host';
import { privateKeyToAccount } from 'viem/accounts';
import type { Hex } from 'viem';
import { evm, evmAccount } from '../../lib/money/chain';
import { q } from '../../lib/core/db';
import { ABI, leafOf, markOf, proofOf, rootFrom, rowsOf } from '../../lib/onchain/leaf';
import { book, bookState, ledgerOfWork, publish, receipt, receiptsOf, sealed, tendReceipts } from '../../lib/onchain/receipts';
import { taskView } from '../../lib/agents/tasks';

const K = (b: string) => ('0x' + b.repeat(32)) as Hex; let server: any, n = 0; const real = globalThis.fetch;
const OWNER = privateKeyToAccount(K('55')).address;
before(async () => {
  server = createRequire(import.meta.url)('ganache').server({ logging: { quiet: true }, chain: { chainId: 4663, hardfork: 'merge' }, wallet: { accounts: [{ secretKey: K('22'), balance: '0x56bc75e2d63100000' }] } });
  await server.listen(8946);
  Object.assign(process.env, { PAY_KEY_EVM: K('33'), TREASURY_EVM: '0x000000000000000000000000000000000000dEaD', OWNER: `me@x.com, ${OWNER}`, RPC_ROBINHOOD: 'http://127.0.0.1:8946' });
  globalThis.fetch = (async (u: any, o: any) => { const s = String(u?.url ?? u); if (s.includes('sourcify')) return Response.json(/verify/.test(s) ? { verificationId: 'x' } : { match: 'exact_match' }); return real(u, o); }) as any;
});
after(async () => { globalThis.fetch = real; await server.close(); });
const fund = () => server.provider.request({ method: 'evm_setAccountBalance', params: [evmAccount().address, '0x2386f26fc10000'] });
const poor = () => server.provider.request({ method: 'evm_setAccountBalance', params: [evmAccount().address, '0x0'] });
let me = '';
beforeEach(async () => { me = 'u' + ++n; await q('insert into users (id, name) values ($1, $1)', [me]); });
const work = async (o: { ago?: number; status?: string; back?: number; worker?: string; file?: string } = {}) => {
  const id = 'r' + ++n, end = Date.now() - (o.ago ?? 0) * 60_000;
  await q(`insert into tasks (id, user_id, worker, title, status) values ($1, $2, $3, 'x', 'done')`, ['t' + id, me, o.worker ?? 'chain']);
  await q(`insert into runs (id, task_id, ask, status, answer, price, created_at, done_at) values ($1, $2, 'Which TSLA?', $3, 'This one.', 80000, $4, $5)`, [id, 't' + id, o.status ?? 'done', new Date(end - 12_000).toISOString(), new Date(end).toISOString()]);
  if (o.back) await q(`insert into ledger (user_id, micros, label, ref) values ($1, $2, 'back', $3)`, [me, o.back, 'back:' + id]);
  if (o.file) await q(`insert into files (id, user_id, task_id, run_id, name, size, data, made) values ($1, $2, $3, $4, 'a.png', 3, $5, true)`, ['f' + id, me, 't' + id, id, Buffer.from(o.file)]);
  return id;
};
const noOf = async (run: string) => (await receiptsOf([run]))[run];

test('a tree of any size proves each of its receipts and nothing else', () => {
  for (const size of [1, 2, 3, 5, 8, 13]) {
    const l = Array.from({ length: size }, (_, i) => leafOf({ no: i + 1, worker: 'Writer', paid: 60000, back: 0, from: 1, to: 2, mark: K('aa') })), rows = rowsOf(l), root = rows.at(-1)![0];
    l.forEach((x, i) => assert.equal(rootFrom(x, proofOf(rows, i)), root)); assert.notEqual(rootFrom(leafOf({ no: 1, worker: 'Writer', paid: 60001, back: 0, from: 1, to: 2, mark: K('aa') }), proofOf(rows, 0)), root);
  }
});
test('nothing is written before the contract is there, and publishing needs a little ETH', async () => {
  await work(); await tendReceipts(); assert.equal((await ledgerOfWork()).sum.tasks, 0); assert.equal((await bookState() as any).ready, false);
  await assert.rejects(publish(), /needs a little ETH/); await fund(); assert.equal((await bookState() as any).ready, true);
  const [a, b] = await Promise.allSettled([publish(), publish()]); assert.equal([a, b].filter((x) => x.status === 'fulfilled').length, 1, 'two presses publish one');
  const c = (await book())!; assert.equal(c.source, true); assert.equal(await evm('robinhood').readContract({ address: c.address, abi: ABI, functionName: 'owner' }), OWNER); await assert.rejects(publish(), /already/);
});
test('work gets a receipt at once and a page after an hour, and the page proves it', async () => {
  await q(`update settings set value = jsonb_set(value::jsonb, '{since}', to_jsonb((now() - interval '3 hours')::text))::text where key = 'receipts'`);
  const a = await work({ ago: 90, file: 'png' }), b = await work({ ago: 80, status: 'failed', back: 80_000 }), c = await work({ ago: 5, worker: 'my:abc' });
  await tendReceipts(); let r = (await receipt(await noOf(a), me))!; assert.equal(r.worker, 'Chain Analyst'); assert.equal(r.to - r.from, 12); assert.equal(r.page, 0); assert.equal(r.sealed, false);
  await tendReceipts(); r = (await receipt(await noOf(a), me))!; assert.equal(r.sealed, true); assert.equal(rootFrom(leafOf(r), r.proof!), r.root);
  const c0 = (await book())!; assert.equal(await evm('robinhood').readContract({ address: c0.address, abi: ABI, functionName: 'check', args: [0n, leafOf(r), r.proof!] }), true); assert.equal(await evm('robinhood').readContract({ address: c0.address, abi: ABI, functionName: 'check', args: [0n, leafOf({ ...r, paid: 1 }), r.proof!] }), false);
  assert.equal(markOf(r.work!.salt, r.work!), r.mark); assert.equal(r.work!.files.length, 1); assert.notEqual(markOf(r.work!.salt, { ...r.work!, answer: 'That one.' }), r.mark);
  const f = (await receipt(await noOf(b)))!; assert.equal(f.back, 80_000); assert.equal(f.work, null, 'a stranger sees no work'); assert.equal((await receipt(await noOf(c)))!.worker, 'Own worker');
  const all = JSON.stringify([await ledgerOfWork(), f]); assert.ok(!/TSLA|This one|my:abc/.test(all) && !all.includes(me)); assert.equal((await ledgerOfWork()).pages.length, 1);
  assert.equal(((await taskView(me, 't' + a)) as any).runs[0].receipt, r.no);
  const o = await sealed(); assert.equal(rowsOf(o.receipts.filter((x) => x.page === 0).map(leafOf)).at(-1)![0], o.pages[0].root); assert.equal(o.next, null); assert.ok(!JSON.stringify(o).includes(me)); assert.equal((await sealed(0, 1)).next, o.receipts[0].no); assert.ok(!o.receipts.some((x) => x.no === c), 'open ones are not in it');
});
test('the next page waits an hour, and a deleted task leaves a receipt that leads nowhere', async () => {
  const a = await work({ ago: 70 }); await tendReceipts(); const no = await noOf(a); assert.equal((await receipt(no))!.page, null, 'the last page was sealed just now');
  await q('delete from users where id = $1', [me]); const r = (await receipt(no, me))!; assert.equal(r.work, null); assert.equal(r.paid, 80_000); assert.equal((await q('select 1 from salts where run_id = $1', [a])).length, 0);
  await q(`update seals set at = now() - interval '61 minutes'`); await tendReceipts(); await tendReceipts(); assert.equal((await receipt(no))!.sealed, true);
});
test('a page that got lost on the way is sent again, and only once', async () => {
  const a = await work({ ago: 70 }); await tendReceipts(); await q(`update seals set at = now() - interval '61 minutes'`); await poor();
  await assert.rejects(tendReceipts(), /no ETH on Robinhood Chain/); const id = (await receipt(await noOf(a)))!.page!; assert.equal(id, 2);
  await tendReceipts(); assert.equal((await receipt(await noOf(a)))!.sealed, false); await fund(); await q(`update seals set at = now() - interval '11 minutes' where status = 'sent'`); await tendReceipts(); await tendReceipts();
  const r = (await receipt(await noOf(a)))!; assert.equal(r.sealed, true); assert.equal(rootFrom(leafOf(r), r.proof!), r.root); assert.equal(Number(await evm('robinhood').readContract({ address: (await book())!.address, abi: ABI, functionName: 'total' })), 3);
});
