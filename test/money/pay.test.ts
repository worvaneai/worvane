import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { Keypair } from '@solana/web3.js';
import { base58 } from '@scure/base';
import { createWalletClient, encodeFunctionData, http, parseAbi, parseEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { base } from 'viem/chains';
import { address, erc20, evm } from '../../lib/money/chain';
import { COINS } from '../../lib/money/coins';
import { q } from '../../lib/core/db';
import { sendSpare, spare, spareNow, dry, flow, plan, pots } from '../../lib/money/flow';
import { order, orderState, sentOrder } from '../../lib/money/pay';
import { overview } from '../../lib/agents/tasks';

const code = JSON.parse(readFileSync(new URL('../support/contracts.json', import.meta.url), 'utf8'));
const K = (n: string) => ('0x' + n.repeat(32)) as `0x${string}`;
const TREASURY = '0x000000000000000000000000000000000000dEaD';
const USDC = COINS.USDC.at.base as `0x${string}`, USDG = COINS.USDG.at.robinhood as `0x${string}`, SMART = '0x00000000000000000000000000000000000c0de0' as const;
const payer = privateKeyToAccount(K('22'));
const real = globalThis.fetch;
let server: any, eth = 3000, solTx: any, credit = 100, web: ((u: string, o: any) => Response | undefined) | undefined;
const w = createWalletClient({ account: payer, chain: base, transport: http('http://127.0.0.1:8945') });
const mine = async (n = 6) => { for (let i = 0; i < n; i++) await server.provider.request({ method: 'evm_mine', params: [] }); };
const bal = async (u: string) => (await overview(u)).balance;
let n = 0; const person = async () => { const id = 'p' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); return id; };

before(async () => {
  const ganache = createRequire(import.meta.url)('ganache');
  server = ganache.server({ logging: { quiet: true }, chain: { chainId: 8453, hardfork: 'merge' }, wallet: { accounts: [{ secretKey: K('22'), balance: '0x56bc75e2d63100000' }] } });
  await server.listen(8945);
  for (const [a, c] of [[USDC, code.token], [USDG, code.token], [SMART, code.pay]]) await server.provider.request({ method: 'evm_setAccountCode', params: [a, c] });
  Object.assign(process.env, { PAY_KEY_EVM: K('33'), TREASURY_EVM: TREASURY, RPC_BASE: 'http://127.0.0.1:8945', RPC_ARBITRUM: 'http://127.0.0.1:1', PAY_KEY_SOL: base58.encode(Keypair.fromSeed(new Uint8Array(32).fill(9)).secretKey), TREASURY_SOL: Keypair.fromSeed(new Uint8Array(32).fill(8)).publicKey.toBase58(), RPC_SOLANA: 'https://sol.test' });
  globalThis.fetch = (async (u: any, o: any) => {
    const s = String(u?.url ?? u);
    const own = web?.(s, o); if (own) return own;
    if (s.includes('127.0.0.1:8945')) return real(u, o);
    if (s.includes('coinbase')) return Response.json({ data: { amount: s.includes('ETH') ? String(eth) : '200' } });
    if (s.includes('kraken')) return Response.json({ result: { X: { c: [s.includes('ETH') ? '3001' : '200.1'] } } });
    if (s.includes('sol.test')) { const b = JSON.parse(o.body); const r = b.method === 'getTransaction' ? solTx : b.method === 'getBalance' ? { context: { slot: 1 }, value: 0 } : { context: { slot: 1 }, value: [] }; return Response.json({ jsonrpc: '2.0', id: b.id, result: r }); }
    if (/publicnode|chain\.robinhood|127.0.0.1:1\b/.test(s)) { const b = JSON.parse(o.body); return Response.json({ jsonrpc: '2.0', id: b.id, result: '0x' + '0'.repeat(64) }); }
    if (s.includes('/credits')) return Response.json({ data: { total_credits: credit, total_usage: 0 } });
    throw new Error('unexpected ' + s);
  }) as any;
});
after(async () => { globalThis.fetch = real; await server.close(); });

test('ETH from a wallet is credited once, after enough blocks, to the right person', async () => {
  const [a, b] = [await person(), await person()];
  const o = await order(a, 20, 'ETH', 'base');
  assert.equal(o.address, address('base')); assert.match(o.amount, /^0\.0066\d+$/); assert.ok(Number(o.amount) * 3000 >= 20 && Number(o.amount) * 3000 < 20.04);
  const tx = await w.sendTransaction({ to: o.address as any, value: BigInt(o.units) });
  assert.equal((await sentOrder(a, o.id, tx)).status, 'seen'); assert.equal(await bal(a), 0);
  await mine();
  const all = await Promise.all([orderState(a, o.id), orderState(a, o.id), sentOrder(a, o.id, tx)]); assert.ok(all.every((x) => x.status === 'paid'));
  assert.equal(await bal(a), 20_000_000);
  const p = await order(b, 20, 'ETH', 'base'); await assert.rejects(sentOrder(b, p.id, tx), /already used/); await assert.rejects(orderState(b, o.id), /gone/);
  assert.equal(await bal(b), 0);
});
test('a wrong amount, a wrong receiver and an older payment are refused, and the right one still counts', async () => {
  const a = await person(); const o = await order(a, 5, 'ETH', 'base');
  for (const v of [{ to: o.address as any, value: BigInt(o.units) - 1n }, { to: TREASURY as any, value: BigInt(o.units) }]) { const tx = await w.sendTransaction(v); await mine(); const r: any = await sentOrder(a, o.id, tx); assert.equal(r.status, 'open'); assert.match(r.note, /does not match/); }
  const tx = await w.sendTransaction({ to: o.address as any, value: BigInt(o.units) }); await mine();
  await q(`update orders set created_at = now() + interval '1 hour' where id = $1`, [o.id]); assert.match(((await sentOrder(a, o.id, tx)) as any).note, /older/);
  await q(`update orders set created_at = now() - interval '1 minute' where id = $1`, [o.id]); assert.equal((await sentOrder(a, o.id, 'https://basescan.org/tx/' + tx)).status, 'paid'); assert.equal(await bal(a), 5_000_000);
  await assert.rejects(sentOrder(a, (await order(a, 5, 'ETH', 'base')).id, 'hello'), /not a transaction/);
});
test('USDC, and a smart wallet that pays through a contract', async () => {
  const a = await person(); const o = await order(a, 50, 'USDC', 'base'); assert.match(o.amount, /^50\.00\d+$/);
  await w.writeContract({ address: USDC, abi: parseAbi(['function mint(address,uint256)']), functionName: 'mint', args: [payer.address, 100_000_000n] });
  const tx = await w.writeContract({ address: USDC, abi: erc20, functionName: 'transfer', args: [o.address as any, BigInt(o.units)] }); await mine();
  assert.equal((await sentOrder(a, o.id, tx)).status, 'paid'); assert.equal(await bal(a), 50_000_000);
  const p = await order(a, 20, 'ETH', 'base');
  const t2 = await w.sendTransaction({ to: SMART, value: BigInt(p.units), data: encodeFunctionData({ abi: parseAbi(['function pay(address) payable']), args: [p.address as any] }) }); await mine();
  assert.equal((await sentOrder(a, p.id, t2)).status, 'paid'); assert.equal(await bal(a), 70_000_000);
});
test('USDG and ETH on Robinhood Chain', async () => {
  const a = await person(); await assert.rejects(order(a, 5, 'USDG', 'base'), /not on that network/); await assert.rejects(order(a, 5, 'USDC', 'robinhood'), /not on that network/);
  process.env.RPC_ROBINHOOD = 'http://127.0.0.1:8945';
  const o = await order(a, 5, 'USDG', 'robinhood'); assert.equal(o.chainId, 4663); assert.match(o.amount, /^5\.00\d+$/); assert.equal(o.token, USDG);
  await w.writeContract({ address: USDG, abi: parseAbi(['function mint(address,uint256)']), functionName: 'mint', args: [payer.address, 100_000_000n] });
  const tx = await w.writeContract({ address: USDG, abi: erc20, functionName: 'transfer', args: [o.address as any, BigInt(o.units)] });
  assert.equal((await sentOrder(a, o.id, 'https://robinhoodchain.blockscout.com/tx/' + tx)).status, 'seen', 'waits for more blocks'); await mine(60); assert.equal((await orderState(a, o.id)).status, 'paid');
  const e = await order(a, 5, 'ETH', 'robinhood'); const t2 = await w.sendTransaction({ to: e.address as any, value: BigInt(e.units) }); await mine(60); assert.equal((await sentOrder(a, e.id, t2)).status, 'paid'); assert.equal(await bal(a), 10_000_000);
  delete process.env.RPC_ROBINHOOD;
});
test('a coin stays where nothing pays the network fee', () => {
  const p = (usd: number, coin: any, chain: any) => ({ usd, coin, chain, units: BigInt(Math.round(usd * 1000)) });
  assert.deepEqual(plan([p(60, 'USDG', 'robinhood')], 15), []); assert.equal(plan([p(60, 'USDG', 'robinhood'), p(1, 'ETH', 'robinhood')], 15).length, 1);
  assert.deepEqual(dry([p(1, 'ETH', 'base'), p(9, 'USDG', 'robinhood'), p(4, 'ETH', 'ethereum'), p(2, 'SOL', 'solana')]), ['robinhood', 'arbitrum']);
});
test('paid late, it counts for what it was worth', async () => {
  const a = await person(); const o = await order(a, 20, 'ETH', 'base');
  await q(`update orders set expires_at = now() - interval '2 hours', price = 6000 where id = $1`, [o.id]);
  eth = 1500; const { forgetPrices } = await import('../../lib/money/chain'); forgetPrices();
  await assert.rejects(order(a, 20, 'ETH', 'base'), /could not get a price/); // the two exchanges disagree
  eth = 3000; forgetPrices(); await q('update orders set usd_micros = 40000000 where id = $1', [o.id]);
  const tx = await w.sendTransaction({ to: o.address as any, value: BigInt(o.units) }); await mine(); await sentOrder(a, o.id, tx);
  const b = await bal(a); assert.ok(b >= 20_000_000 && b < 20_100_000, String(b));
});
test('SOL', async () => {
  const a = await person(); const o = await order(a, 5, 'SOL', 'solana'); assert.match(o.amount, /^0\.025\d+$/);
  const from = Keypair.generate().publicKey.toBase58(), sig = base58.encode(new Uint8Array(64).fill(200));
  const shape = (got: bigint) => ({ slot: 1, blockTime: Math.floor(Date.now() / 1000), meta: { err: null, fee: 5000, preBalances: [10 ** 10, 0], postBalances: [10 ** 10 - Number(got) - 5000, Number(got)], preTokenBalances: [], postTokenBalances: [], innerInstructions: [], logMessages: [] }, transaction: { signatures: [sig], message: { accountKeys: [{ pubkey: from, signer: true, writable: true }, { pubkey: o.address, signer: false, writable: true }], instructions: [], recentBlockhash: from } }, version: 'legacy' });
  solTx = null; assert.equal((await sentOrder(a, o.id, sig)).status, 'seen');
  solTx = shape(BigInt(o.units) - 1n); assert.equal((await orderState(a, o.id)).status, 'open');
  solTx = shape(BigInt(o.units)); assert.equal((await sentOrder(a, o.id, sig)).status, 'paid'); assert.equal(await bal(a), 5_000_000);
});
test('everything above the float goes to the treasury, and only there', async () => {
  const before = await pots(); const total = before.reduce((x, p) => x + p.usd, 0); assert.ok(total > 80, String(total));
  credit = 100; process.env.OPENROUTER_MANAGEMENT_KEY = 'k';
  const was = await evm('base').getBalance({ address: TREASURY as any });
  await Promise.all([flow(), flow()]);
  const left = (await pots()).reduce((x, p) => x + p.usd, 0); assert.ok(left > 14 && left < 16.5, 'left ' + left);
  const usdc = await evm('base').readContract({ address: USDC, abi: erc20, functionName: 'balanceOf', args: [TREASURY as any] }); const got = Number((await evm('base').getBalance({ address: TREASURY as any })) - was) / 1e18 * 3000 + Number(usdc) / 1e6;
  assert.ok(Math.abs(got + left - total) < 0.6, `${got} + ${left} of ${total}`);
  const m = await q(`select kind, status, tx from moves`); assert.ok(m.length <= 2 && m.every((x) => x.kind === 'sweep' && x.status === 'done' && /^0x/.test(x.tx)));
  await flow(); assert.equal((await q('select 1 from moves')).length, m.length, 'nothing more to send');
});
test('by hand, all but other people\'s money and the fees goes to the treasury, once', async () => {
  const p = (usd: number, coin: any, chain: any) => ({ usd, coin, chain, units: BigInt(Math.round(usd * 1000)) }), of = (l: any[]) => l.map((x) => [x.pot.coin, +x.usd.toFixed(2)]);
  assert.deepEqual(of(spare([p(2.05, 'ETH', 'robinhood')], 0)), [['ETH', 1.8]]); assert.deepEqual(spare([p(2.05, 'ETH', 'robinhood')], 1.9), []); assert.deepEqual(spare([p(9, 'USDG', 'robinhood')], 0), [], 'nothing pays the fee');
  assert.deepEqual(of(spare([p(20, 'USDG', 'robinhood'), p(1, 'ETH', 'robinhood')], 5)), [['USDG', 15.75]]); assert.deepEqual(of(spare([p(20, 'USDG', 'robinhood'), p(1, 'ETH', 'robinhood')], 0)), [['USDG', 20], ['ETH', 0.75]]);
  await q('delete from ledger'); await q('delete from payouts'); await q(`update orders set expires_at = now() - interval '1 day', seen_at = null`);
  const a = await person(), b = await person(), add = (u: string, ref: string, usd: number) => q('insert into ledger (user_id, micros, ref, label) values ($1, $2, $3, $4)', [u, usd * 1e6, ref, 'x']);
  await add(a, 'pay:1', 5); await add(a, 'run:1', -1); await add(b, 'gift', 50);
  const all = await pots(), total = all.reduce((n, x) => n + x.usd, 0), s = await spareNow(all); assert.equal(s.held, 4, 'free credit is not money'); assert.ok(Math.abs(s.usd - (total - 4)) < 0.4, `${s.usd} of ${total}`);
  await assert.rejects(sendSpare(s.usd + 3), /amount has changed/); await assert.rejects(sendSpare(NaN), /amount has changed/); assert.equal((await q(`select 1 from moves where what like '%by hand'`)).length, 0);
  const both = await Promise.allSettled([sendSpare(s.usd), sendSpare(s.usd)]); assert.equal(both.filter((x) => x.status === 'fulfilled').length, 1); assert.match(String((both.find((x) => x.status === 'rejected') as any).reason), /something else|nothing to send|changed/);
  const left = (await pots()).reduce((n, x) => n + x.usd, 0); assert.ok(left >= 3.99 && left < 4.6, 'left ' + left); // a transfer costs ten cents on this test chain, and less than one on the real ones
  const m = await q(`select status, tx from moves where what like '%by hand'`); assert.ok(m.length > 0 && m.every((x) => x.status === 'done' && /^0x/.test(x.tx)));
  await assert.rejects(sendSpare(0), /nothing to send/); assert.equal((await spareNow(await pots())).usd, 0);
});
test('the plan keeps fees behind and leaves small pots alone', () => {
  const p = (usd: number, coin: any, chain: any) => ({ usd, coin, chain, units: BigInt(Math.round(usd * 1000)) });
  assert.deepEqual(plan([p(10, 'ETH', 'base'), p(4, 'USDC', 'base')], 15), []);
  assert.deepEqual(plan([p(60, 'ETH', 'base'), p(20, 'USDC', 'base')], 15).map((x) => [x.pot.coin, x.usd, x.units]), [['ETH', 59, 58999n], ['USDC', 6, 6000n]]);
  assert.equal(plan([p(18, 'ETH', 'ethereum'), p(30, 'SOL', 'solana')], 0).length, 1);
});
test('credit is bought when it runs low, within the daily limit, and never on a bad quote', async () => {
  // Fill the wallet, then let the credit run low.
  await (await import('viem')).createPublicClient; await w.sendTransaction({ to: address('base') as any, value: parseEther('0.02') }); await mine();
  await q('delete from moves'); credit = 1; let asks = 0; const calls: any[] = [];
  let usd = 5.6, value = '1900000000000000', chainId = 8453, onTempo = 0n;
  web = (u, o) => {
    if (u.includes('rpc.tempo')) { const b = JSON.parse(o.body); return Response.json({ jsonrpc: '2.0', id: b.id, result: '0x' + onTempo.toString(16).padStart(64, '0') }); }
    if (u.includes('relay.link')) { asks++; const b = JSON.parse(o.body); calls.push(b); if (b.originCurrency === USDC) return Response.json({ details: { currencyIn: { amountUsd: String(usd) } }, steps: [{ kind: 'transaction', items: [{ data: { to: USDC, value: '0', chainId, data: encodeFunctionData({ abi: erc20, functionName: 'transfer', args: [SMART, value.startsWith('9') ? 9_000_000n : 5_600_000n] }) } }] }] }); return Response.json({ details: { currencyIn: { amountUsd: String(usd) } }, steps: [{ id: 'deposit', kind: 'transaction', items: [{ status: 'incomplete', data: { to: SMART, data: '0x', value, chainId } }] }] }); }
  };
  await server.provider.request({ method: 'evm_setAccountCode', params: [SMART, '0x'] });
  usd = 9; await flow(); let m = await q('select * from moves'); assert.match(m.find((x) => x.kind === 'bridge')!.note, /Relay asks \$9/);
  usd = 5.6; value = '9000000000000000'; await flow(); m = await q(`select * from moves where kind = 'bridge' order by at desc`); assert.match(m[0].note, /more than the quote/);
  value = '1900000000000000'; await flow(); m = await q(`select * from moves where kind = 'bridge' order by at desc`); assert.equal(m[0].status, 'done'); assert.match(m[0].tx, /^0x/);
  // What is left is written down, and with too little of it no task is taken.
  const { startTask } = await import('../../lib/agents/tasks'), who = (await q('select id from users limit 1'))[0].id; assert.equal(JSON.parse((await q(`select value from settings where key = 'credit'`))[0].value).left, 1);
  credit = 0.05; await q(`update moves set at = now() - interval '2 days'`); await flow(); const had = (await q('select count(*)::int as n from ledger'))[0].n;
  await assert.rejects(startTask(who, 'writer', 'A line for the door'), /paused/); assert.equal((await q('select count(*)::int as n from ledger'))[0].n, had); credit = 1; await q(`update settings set value = '{"left":9,"at":0}' where key = 'credit'`);
  assert.deepEqual([calls[0].destinationChainId, calls[0].tradeType, calls[0].amount, calls[0].recipient], [4217, 'EXACT_OUTPUT', '5500000', address('base')]);
  const n0 = asks; await flow(); assert.equal(asks, n0, 'waits for the money to arrive');
  await q(`update moves set status = 'failed' where kind = 'bridge'`); await flow(); assert.equal(asks, n0, 'three failures in a day stop it');
});

test('the credit itself: the right coin is chosen, signed and only paid once', async () => {
  const { Challenge } = await import('mppx');
  const offer = (currency: string, amount: string) => Challenge.serialize(Challenge.from({ id: 'c' + currency.slice(-4), realm: 'openrouter.ai', method: 'tempo', intent: 'charge', request: { amount, currency, recipient: '0x000000000000000000000000000000000000b0b0', methodDetails: { chainId: 4217 } }, expires: new Date(Date.now() + 300_000).toISOString() } as any));
  await q('delete from moves'); credit = 1; const posts: any[] = []; let amount = '9250000', state = 'processing';
  web = (u, o) => {
    if (u.includes('rpc.tempo')) { const one = (b: any) => ({ jsonrpc: '2.0', id: b.id, result: ({ eth_chainId: '0x1079', eth_getTransactionCount: '0x1', eth_estimateGas: '0x30000', eth_gasPrice: '0x3b9aca00', eth_maxPriorityFeePerGas: '0x0', eth_getBlockByNumber: { number: '0x10', timestamp: '0x' + Math.floor(Date.now() / 1000).toString(16), baseFeePerGas: '0x3b9aca00', gasLimit: '0x1c9c380', gasUsed: '0x0', hash: '0x' + '1'.repeat(64), transactions: [] } } as any)[b.method] ?? '0x' + (9_000_000n).toString(16).padStart(64, '0') }); const b = JSON.parse(o.body); return Response.json(Array.isArray(b) ? b.map(one) : one(b)); }
    if (u.includes('/purchases/pi_1')) return Response.json({ data: { id: 'pi_1', status: state } });
    if (u.endsWith('/purchases')) {
      const h = new Headers(o.headers); posts.push(h);
      if (!/Payment /.test((h.get('authorization') ?? '') + (h.get('payment-authorization') ?? ''))) { const r = new Headers(); r.append('www-authenticate', offer('0x20c0000000000000000000006a37DA5C996874BE', '5250000')); r.append('www-authenticate', offer('0x20C000000000000000000000b9537d11c60E8b50', amount)); return new Response('{}', { status: 402, headers: r }); }
      return Response.json({ data: { id: 'pi_1', status: 'processing' } }, { status: 202 });
    }
  };
  await flow(); let m = await q(`select * from moves where kind = 'buy'`); assert.equal(m[0].status, 'failed'); assert.match(m[0].note, /asks 9.25/);
  amount = '5250000'; await flow(); m = await q(`select * from moves where kind = 'buy' and status <> 'failed'`);
  assert.equal(m[0]?.tx, 'pi_1', JSON.stringify(await q('select note from moves'))); assert.equal(m[0].status, 'sent'); assert.equal(posts.length, 3);
  assert.equal(posts[2].get('x-api-key'), 'k'); assert.equal(posts[2].get('idempotency-key'), posts[1].get('idempotency-key'));
  await flow(); assert.equal(posts.length, 3, 'waits while one is open');
  state = 'credited'; credit = 6; await flow(); assert.equal((await q(`select status from moves where tx = 'pi_1'`))[0].status, 'done');
});
