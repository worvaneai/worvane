import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { say, script, studio } from '../support/parts';
import '../support/host';
import code from '../support/contracts.json';
import { privateKeyToAccount } from 'viem/accounts';
import { createWalletClient, http, parseAbi, type Hex } from 'viem';
import { base } from 'viem/chains';
import { evm, evmAccount } from '../../lib/money/chain';
import { q } from '../../lib/core/db';
import { tendHires } from '../../lib/money/hire';
import { overview } from '../../lib/agents/tasks';
import { GET, POST } from '../../app/api/hire/[worker]/route';
import { GET as JOB } from '../../app/api/hire/jobs/[id]/route';
import { GET as FILE } from '../../app/api/hire/jobs/[id]/[file]/route';
import { GET as LIST } from '../../app/api/hire/route';

const K = (b: string) => ('0x' + b.repeat(32)) as Hex, USDG = '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168'; let server: any; const real = globalThis.fetch;
const abi = parseAbi(['function mint(address,uint256)', 'function balanceOf(address) view returns (uint256)', 'function transfer(address,uint256) returns (bool)']);
let agent = privateKeyToAccount(K('66'));
const w = () => createWalletClient({ account: privateKeyToAccount(K('22')), chain: { ...base, id: 4663 }, transport: http('http://127.0.0.1:8947') });
const has = (a: string) => evm('robinhood').readContract({ address: USDG, abi, functionName: 'balanceOf', args: [a as Hex] });
before(async () => {
  server = createRequire(import.meta.url)('ganache').server({ logging: { quiet: true }, chain: { chainId: 4663, hardfork: 'merge' }, wallet: { accounts: [{ secretKey: K('22'), balance: '0x56bc75e2d63100000' }] } });
  await server.listen(8947); await server.provider.request({ method: 'evm_setAccountCode', params: [USDG, code.dollar] });
  Object.assign(process.env, { PAY_KEY_EVM: K('33'), TREASURY_EVM: '0x000000000000000000000000000000000000dEaD', RPC_ROBINHOOD: 'http://127.0.0.1:8947' });
  await server.provider.request({ method: 'evm_setAccountBalance', params: [evmAccount().address, '0x2386f26fc10000'] });
});
after(async () => { globalThis.fetch = real; await server.close(); });
beforeEach(async () => { agent = privateKeyToAccount(('0x' + randomBytes(32).toString('hex')) as Hex); await w().writeContract({ address: USDG, abi, functionName: 'mint', args: [agent.address, 200_000n] }); Object.assign(script, { work: [], asks: [] }); });
const url = (s: string) => 'https://worvane.test/api/hire' + s, un = (h: string | null) => JSON.parse(Buffer.from(h!, 'base64').toString());
const post = (worker: string, b: object, header?: string, h: object = {}) => POST(new Request(url('/' + worker), { method: 'POST', body: JSON.stringify(b), headers: { host: 'worvane.test', 'content-type': 'application/json', ...(header && { 'payment-signature': header }), ...h } }), { params: Promise.resolve({ worker }) });
/** What an x402 client does with the answer 402. */
const sign = async (t: any, o: { by?: typeof agent; value?: string; to?: string; before?: number; nonce?: Hex; accepted?: object } = {}) => {
  const x = t.accepts[0], now = Math.floor(Date.now() / 1000), a = { from: agent.address, to: o.to ?? x.payTo, value: o.value ?? x.amount, validAfter: String(now - 60), validBefore: String(o.before ?? now + x.maxTimeoutSeconds), nonce: o.nonce ?? (('0x' + randomBytes(32).toString('hex')) as Hex) };
  const signature = await (o.by ?? agent).signTypedData({ domain: { name: x.extra.name, version: x.extra.version, chainId: Number(x.network.split(':')[1]), verifyingContract: x.asset }, types: { TransferWithAuthorization: [{ name: 'from', type: 'address' }, { name: 'to', type: 'address' }, { name: 'value', type: 'uint256' }, { name: 'validAfter', type: 'uint256' }, { name: 'validBefore', type: 'uint256' }, { name: 'nonce', type: 'bytes32' }] }, primaryType: 'TransferWithAuthorization', message: { ...a, value: BigInt(a.value), validAfter: BigInt(a.validAfter), validBefore: BigInt(a.validBefore) } as any });
  return Buffer.from(JSON.stringify({ x402Version: 2, resource: t.resource, accepted: { ...x, ...o.accepted }, payload: { signature, authorization: a } })).toString('base64');
};
const offer = async (worker = 'chain') => un((await post(worker, { task: 'Which TSLA is real?' })).headers.get('payment-required'));
const user = async () => (await q(`select user_id from identities where value = $1`, [agent.address]))[0]?.user_id;

test('without a payment it says the price, and the list says who can be hired', async () => {
  const r = await post('chain', { task: 'x' }); assert.equal(r.status, 402); const t = un(r.headers.get('payment-required')); assert.deepEqual(await r.json(), t); assert.equal(t.x402Version, 2); assert.equal(t.accepts[0].network, 'eip155:4663'); assert.equal(t.accepts[0].amount, '80000'); assert.equal(t.accepts[0].payTo, evmAccount().address); assert.equal(t.resource.url, url('/chain'));
  assert.equal((await GET(new Request(url('/writer')), { params: Promise.resolve({ worker: 'writer' }) })).status, 402); assert.equal((await post('builder', {})).status, 404);
  const l = await (await LIST(new Request(url('')))).json() as any; assert.deepEqual(l.workers.map((x: any) => [x.id, x.price]), [['researcher', '$0.08'], ['chain', '$0.08'], ['writer', '$0.06'], ['studio', '$0.12']]);
});
test('it signs, the work is done, and only then the money moves', async () => {
  const t = await offer(), h = await sign(t), was = await has(evmAccount().address); let during = 0n;
  script.work = [async () => { during = await has(agent.address); return say('The one at 0x322F.'); }];
  const r = await post('chain', { task: 'Which TSLA is real?' }, h); assert.equal(r.status, 200); const j = await r.json() as any, p = un(r.headers.get('payment-response'));
  assert.equal(j.status, 'done'); assert.match(j.answer, /0x322F/); assert.equal(p.success, true); assert.equal(p.payer, agent.address); assert.match(p.transaction, /^0x.{64}$/); assert.equal(during, 200_000n, 'not a cent before the work is done');
  assert.equal(await has(agent.address), 120_000n); assert.equal(await has(evmAccount().address) - was, 80_000n);
  const again = await post('chain', { task: 'Which TSLA is real?' }, h); assert.equal(again.status, 200); assert.equal((await again.json() as any).id, j.id); assert.equal(await has(agent.address), 120_000n, 'the same signature is not paid or worked twice');
  const o = await overview(await user()); assert.equal(o.balance, 0); assert.equal(o.tasks.length, 1); assert.equal((await JOB(new Request(url('/jobs/' + j.id)), { params: Promise.resolve({ id: j.id }) })).status, 200); assert.equal((await JOB(new Request(url('/jobs/x')), { params: Promise.resolve({ id: 'x' }) })).status, 404);
  assert.ok(!script.asks.some((a) => /hand_over/.test(a)));
});
test('work that fails costs nothing and leaves nothing', async () => {
  script.work = [new Error('down'), new Error('down'), new Error('down'), new Error('down')]; const r = await post('writer', { task: 'Write a line' }, await sign(await offer('writer')));
  assert.equal(r.status, 502); assert.match((await r.json() as any).error, /not charged/); assert.equal(await has(agent.address), 200_000n); const o = await overview(await user()); assert.equal(o.balance, 0); assert.equal(o.tasks.length, 0); assert.equal(o.ledger.length, 0);
});
test('a wrong payment is refused before any work', async () => {
  const t = await offer(), bad = async (h: string, re: RegExp) => { const r = await post('chain', { task: 'Which TSLA?' }, h); assert.equal(r.status, 402); assert.match((await r.json() as any).error, re); assert.equal(un(r.headers.get('payment-response')).success, false); };
  await bad(await sign(t, { value: '1' }), /price is 80000/); await bad(await sign(t, { to: agent.address }), /another address/); await bad(await sign(t, { by: privateKeyToAccount(K('77')) }), /does not belong/); await bad(await sign(t, { before: Math.floor(Date.now() / 1000) + 60 }), /at least 420/); await bad(await sign(t, { accepted: { network: 'eip155:8453' } }), /Robinhood Chain/);
  await w().writeContract({ address: USDG, abi, functionName: 'mint', args: [evmAccount().address, 1n] }); agent = privateKeyToAccount(K('78')); await bad(await sign(t), /not enough USDG/); assert.equal((await post('chain', { task: 'Which TSLA?' }, 'nonsense')).status, 400); assert.equal((await post('chain', { task: 'Which TSLA?' }, await sign(t), { 'x-vercel-ip-country': 'KP' })).status, 451); assert.equal(script.asks.length, 0); assert.equal(await user(), undefined);
});
test('who empties the wallet meanwhile gets no answer, and after two times no more work', async () => {
  const t = await offer(); await server.provider.request({ method: 'evm_addAccount', params: [agent.address, ''] }); await server.provider.request({ method: 'evm_setAccountBalance', params: [agent.address, '0x2386f26fc10000'] });
  for (let i = 0; i < 2; i++) {
    script.work = [async () => { const all = await has(agent.address); await createWalletClient({ account: agent, chain: { ...base, id: 4663 }, transport: http('http://127.0.0.1:8947') }).writeContract({ address: USDG, abi, functionName: 'transfer', args: [K('01').slice(0, 42) as Hex, all] }); return say('Secret answer.'); }];
    const r = await post('chain', { task: 'Which TSLA?' }, await sign(t)); assert.equal(r.status, 402); assert.ok(!/Secret/.test(await r.text())); assert.equal((await overview(await user())).tasks.length, 0); assert.equal((await overview(await user())).balance, 0);
    await w().writeContract({ address: USDG, abi, functionName: 'mint', args: [agent.address, 200_000n] });
  }
  assert.equal((await post('chain', { task: 'Which TSLA?' }, await sign(t))).status, 403); assert.ok((await q(`select sum(cost) as c from hires where payer = $1`, [agent.address]))[0].c > 0, 'the cost still counts for the daily limit');
});
test('a picture comes with an address of its own, and a server that stopped halfway is made up for', async () => {
  const r = await post('studio', { task: 'A red door', shape: 'square' }, await sign(await offer('studio'))), j = await r.json() as any; assert.equal(r.status, 200, JSON.stringify(j)); assert.equal(j.files.length, 1); assert.equal(studio.length > 0, true);
  const [id, file] = j.files[0].url.split('/').slice(-2); assert.equal((await FILE(new Request(j.files[0].url), { params: Promise.resolve({ id, file }) })).status, 200); assert.equal((await FILE(new Request(j.files[0].url), { params: Promise.resolve({ id: 'other', file }) })).status, 404);
  // The same job, as if the server had stopped between the work and the payment.
  agent = privateKeyToAccount(('0x' + randomBytes(32).toString('hex')) as Hex); await w().writeContract({ address: USDG, abi, functionName: 'mint', args: [agent.address, 200_000n] });
  const h = await sign(await offer()), a = un(h).payload; const [u] = await q(`insert into users (id, name) values ('late', 'x') returning id`); await q(`insert into tasks (id, user_id, worker, title, status) values ('late', 'late', 'chain', 'x', 'done')`); await q(`insert into runs (id, task_id, ask, status, answer, price, done_at) values ('late', 'late', 'x', 'done', 'Here.', 80000, now())`);
  await q(`insert into hires (id, user_id, task_id, run_id, worker, payer, units, "after", "before", nonce, signature, at) values ('late', $1, 'late', 'late', 'chain', $2, 80000, $3, $4, $5, $6, now() - interval '5 minutes')`, [u.id, agent.address, a.authorization.validAfter, a.authorization.validBefore, a.authorization.nonce, a.signature]);
  await tendHires(); assert.equal(await has(agent.address), 120_000n); assert.equal((await (await JOB(new Request(url('/jobs/late')), { params: Promise.resolve({ id: 'late' }) })).json() as any).answer, 'Here.');
});
